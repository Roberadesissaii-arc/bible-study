// Sends one notification to every device that turned notifications on for a topic (Profile → Notifications). Used by
// scripts/push.mts (by hand) and server/teaching-announce.ts (when a scheduled teaching opens). Reads push_subscriptions
// with the Supabase secret key and signs with VAPID_PRIVATE_KEY (never VITE_). Addresses the push service reports as
// gone (404/410) are removed. Returns counts only, never addresses or keys.
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { pushEndpointOk } from "./push-endpoint";

export type Topic = "teachings" | "podcasts" | "updates";
export interface PushMessage { topic: Topic; title: string; body: string; url: string; tag?: string }

/** the keys sending needs that are missing from `env` (empty when it can send) */
export function pushMissing(env: Record<string, string | undefined>) {
  const need = ["SUPABASE_URL", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"].filter((k) => !env[k]);
  if (!(env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY)) need.push("SUPABASE_SECRET_KEY");
  return need;
}

const client = (env: Record<string, string | undefined>) => {
  const need = pushMissing(env);
  if (need.length) throw new Error(`push: missing ${need.join(", ")}`);
  webpush.setVapidDetails(env.VAPID_SUBJECT!, env.VITE_VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  return createClient(env.SUPABASE_URL!, (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY)!, { auth: { persistSession: false } });
};
type Sub = { endpoint: string; p256dh: string; auth: string };

async function deliver(db: ReturnType<typeof client>, subs: Sub[], payload: string) {
  let sent = 0, gone = 0, failed = 0, refused = 0;
  for (const s of subs) {
    // never contact an address that is not a browser push service (F11: no requests to arbitrary or internal hosts)
    if (!pushEndpointOk(s.endpoint)) { refused++; continue; }
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 24 * 3600, urgency: "normal", timeout: 10_000 });
      sent++;
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); }
      else failed++;
    }
  }
  return { devices: subs.length, sent, gone, failed, refused };
}

export async function sendToTopic(env: Record<string, string | undefined>, msg: PushMessage, opts: { dry?: boolean } = {}) {
  const db = client(env);
  const { data, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").contains("topics", [msg.topic]);
  if (error) throw new Error(`push: couldn't read subscriptions (${error.code ?? error.message})`);
  const subs = (data ?? []) as Sub[];
  if (opts.dry) return { devices: subs.length, sent: 0, gone: 0, failed: 0, refused: 0 };
  return deliver(db, subs, JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, tag: msg.tag ?? msg.topic }));
}

/** Operations alerts (server/alerts.ts): every device of every admin account, whatever topics it chose. */
export async function sendToAdmins(env: Record<string, string | undefined>, msg: Omit<PushMessage, "topic">) {
  const db = client(env);
  const admins = await db.from("profiles").select("id").eq("role", "admin");
  if (admins.error) throw new Error(`push: couldn't read admins (${admins.error.code ?? admins.error.message})`);
  const ids = (admins.data ?? []).map((r) => (r as { id: string }).id);
  if (!ids.length) return { devices: 0, sent: 0, gone: 0, failed: 0, refused: 0 };
  const { data, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", ids);
  if (error) throw new Error(`push: couldn't read subscriptions (${error.code ?? error.message})`);
  return deliver(db, (data ?? []) as Sub[], JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, tag: msg.tag ?? "ops" }));
}
