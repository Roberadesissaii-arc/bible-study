// Sends a phone notification to every device that turned notifications on for a topic (Profile → Notifications).
// Server only: reads push_subscriptions with the Supabase secret key and signs with VAPID_PRIVATE_KEY (never VITE_).
// Addresses the push service reports as gone (404/410) are removed. Prints counts only, never addresses or keys.
//   npx tsx --tsconfig tsconfig.app.json scripts/push.mts --topic teachings --title "New teaching" --body "…" --url "/plans?view=teachings" [--dry]
//   npx tsx … scripts/push.mts --teaching <id> [--dry]   announces a teaching from teachings.ts
//   npx tsx … scripts/push.mts --keys    makes a new VAPID key pair and writes it to .env.local (prints nothing secret)
import { appendFileSync, readFileSync } from "node:fs";
import webpush from "web-push";
import { sendToTopic, type PushMessage, type Topic } from "../server/push-send";

export type { PushMessage, Topic };
function env(): Record<string, string> {
  const out: Record<string, string> = {};
  try { for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) out[m[1]] = m[2].trim(); } } catch { /* host env only */ }
  for (const [k, v] of Object.entries(process.env)) if (v) out[k] = v;
  return out;
}

/** send one message to every device subscribed to its topic; returns counts */
export const sendPush = (msg: PushMessage, opts: { dry?: boolean } = {}) => sendToTopic(env(), msg, opts);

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
