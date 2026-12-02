// Sends a phone notification to every device that turned notifications on for a topic (Profile → Notifications).
// Server only: reads push_subscriptions with the Supabase secret key and signs with VAPID_PRIVATE_KEY (never VITE_).
// Addresses the push service reports as gone (404/410) are removed. Prints counts only, never addresses or keys.
//   npx tsx --tsconfig tsconfig.app.json scripts/push.mts --topic teachings --title "New teaching" --body "…" --url "/plans?view=teachings" [--dry]
//   npx tsx … scripts/push.mts --teaching <id> [--dry]   announces a teaching from teachings.ts
//   npx tsx … scripts/push.mts --keys    makes a new VAPID key pair and writes it to .env.local (prints nothing secret)
import { appendFileSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { pushEndpointOk } from "../server/push-endpoint";

export type Topic = "teachings" | "podcasts" | "updates";
export interface PushMessage { topic: Topic; title: string; body: string; url: string; tag?: string }

function env(): Record<string, string> {
  const out: Record<string, string> = {};
  try { for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) out[m[1]] = m[2].trim(); } } catch { /* host env only */ }
  for (const [k, v] of Object.entries(process.env)) if (v) out[k] = v;
  return out;
}

/** send one message to every device subscribed to its topic; returns counts */
export async function sendPush(msg: PushMessage, opts: { dry?: boolean } = {}) {
  const e = env();
  const need = ["SUPABASE_URL", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"].filter((k) => !e[k]);
  if (!(e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY)) need.push("SUPABASE_SECRET_KEY");
  if (need.length) throw new Error(`push: missing ${need.join(", ")}`);
  webpush.setVapidDetails(e.VAPID_SUBJECT, e.VITE_VAPID_PUBLIC_KEY, e.VAPID_PRIVATE_KEY);
  const db = createClient(e.SUPABASE_URL, e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").contains("topics", [msg.topic]);
  if (error) throw new Error(`push: couldn't read subscriptions (${error.code ?? error.message})`);
  const subs = data ?? [];
  if (opts.dry) return { devices: subs.length, sent: 0, gone: 0, failed: 0 };
  const payload = JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, tag: msg.tag ?? msg.topic });
  let sent = 0, gone = 0, failed = 0, refused = 0;
  for (const s of subs) {
    // never contact an address that is not a browser push service (F11: no requests to arbitrary or internal hosts)
    if (!pushEndpointOk(s.endpoint)) { refused++; continue; }
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 24 * 3600, urgency: "normal" });
      sent++;
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); }
      else failed++;
    }
  }
  return { devices: subs.length, sent, gone, failed, refused };
}

const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/push.mts")) {
  if (process.argv.includes("--keys")) {
    const e = env();
    if (e.VAPID_PRIVATE_KEY) { console.log("VAPID keys are already in .env.local (or the environment); nothing changed."); process.exit(0); }
    const k = webpush.generateVAPIDKeys();
    appendFileSync(".env.local", `\n# ── Phone notifications (web push, scripts/push.mts) ──\nVITE_VAPID_PUBLIC_KEY=${k.publicKey}\nVAPID_PRIVATE_KEY=${k.privateKey}\nVAPID_SUBJECT=${e.VAPID_SUBJECT || "https://bible-study.onrender.com"}\n`);
    console.log("Wrote VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT to .env.local (values not shown).");
    process.exit(0);
  }
  // --teaching <id>: the title and summary come from src/content/teachings.ts (send it once the new build is live)
  const tid = arg("teaching");
  const t = tid ? (await import("../src/content/teachings")).TEACHINGS.find((x) => x.id === tid) : undefined;
  if (tid && !t) { console.error(`no teaching "${tid}" in src/content/teachings.ts`); process.exit(1); }
  const topic = (t ? "teachings" : arg("topic") ?? "teachings") as Topic;
  if (!["teachings", "podcasts", "updates"].includes(topic)) { console.error("--topic teachings|podcasts|updates"); process.exit(1); }
  const title = t ? `New teaching: ${t.title}` : arg("title"), body = t ? (t.subtitle ?? t.blurb) : arg("body") ?? "", url = t ? "/plans?view=teachings" : arg("url") ?? "/";
  if (!title) { console.error('usage: push.mts --topic teachings --title "…" --body "…" --url "/…" [--dry]'); process.exit(1); }
  const r = await sendPush({ topic, title, body, url }, { dry: process.argv.includes("--dry") });
  console.log(`${topic}: ${r.devices} device(s)${process.argv.includes("--dry") ? " (dry run, nothing sent)" : ` · sent ${r.sent} · removed ${r.gone} gone · failed ${r.failed}`}`);
}
