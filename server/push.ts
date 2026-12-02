// POST /api/push/test — "Send me a test notification" (System check): sends a short notification to the caller's own
// devices only (the Supabase sign-in token says who is asking; guests count). Needs SUPABASE_URL, the secret key and
// the VAPID pair (VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT) on the server. At most 5 a minute per person.
// Only addresses of real browser push services are contacted (server/push-endpoint.ts). Answers
// { devices, sent, gone, failed, refused }; nothing about the addresses themselves.
import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { sameOrigin } from "./runtime";
import { sendJson as json, windowLimiter } from "./http";
import { pushEndpointOk } from "./push-endpoint";

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
const perUser = windowLimiter(5);

export function mountPush(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/push/test", (req, res, next) => {
    if (req.method !== "POST") return next();
    void (async () => {
      if (!sameOrigin(req)) return json(res, 403, { error: "forbidden" });
      const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
      if (!env.SUPABASE_URL || !secret || !env.VITE_VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return json(res, 503, { error: "not_configured" });
      const token = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      if (!token) return json(res, 401, { error: "sign_in_required" });
      const db = createClient(env.SUPABASE_URL, secret, { auth: { persistSession: false } });
      const { data: who } = await db.auth.getUser(token);
      const uid = who?.user?.id;
      if (!uid) return json(res, 401, { error: "sign_in_required" });
      if (perUser.limited(uid)) return json(res, 429, { error: "too_fast" });
      const { data: subs, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", uid);
      if (error) return json(res, 500, { error: "database" });
      webpush.setVapidDetails(env.VAPID_SUBJECT || "https://bible-study.onrender.com", env.VITE_VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
      const payload = JSON.stringify({ title: "Bible Study", body: "Test notification: notifications work on this device.", url: "/check", tag: "test" });
      let sent = 0, gone = 0, failed = 0, refused = 0;
      for (const s of subs ?? []) {
        if (!pushEndpointOk(s.endpoint)) { refused++; continue; }
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 600, timeout: 10_000 }); sent++; }
        catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { gone++; await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); } else failed++;
        }
      }
      json(res, 200, { devices: subs?.length ?? 0, sent, gone, failed, refused });
    })().catch(() => json(res, 500, { error: "server" }));
  });
}
