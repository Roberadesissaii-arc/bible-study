// POST /api/account/delete  { confirm: "DELETE" }  — deletes the caller's own account and data (audit F04).
// Who is asking comes from their Supabase sign-in token (guests may delete their guest data too). With the secret key the
// server removes the person's painted pictures from storage and then deletes the auth user; every table that belongs to
// a person references auth.users with ON DELETE CASCADE, so their notes, highlights, bookmarks, studies, plans, state,
// usage, push devices, Huddle games and shared studies they own go with it. Analytics events keep no link (SET NULL).
// Shared studies they only joined lose them as a member; shared studies they OWN are deleted for everyone.
import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import { sameOrigin, runtime } from "./runtime";
import { bodyError, readBody, sendJson as json, windowLimiter } from "./http";
import { log } from "./log";

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
const perUser = windowLimiter(3);

export function mountAccount(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/account/delete", (req, res, next) => {
    if (req.method !== "POST") return next();
    void (async () => {
      if (!sameOrigin(req)) return json(res, 403, { error: "forbidden" });
      let body: { confirm?: unknown };
      try { body = JSON.parse(await readBody(req, 2_000)); } catch (e) { return e instanceof SyntaxError ? json(res, 400, { error: "bad_json" }) : bodyError(res, e); }
      if (body?.confirm !== "DELETE") return json(res, 400, { error: "confirmation_required" });
      const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
      if (!env.SUPABASE_URL || !secret) return json(res, 503, { error: "not_configured" });
      const token = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      if (!token) return json(res, 401, { error: "sign_in_required" });
      const admin = createClient(env.SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: who } = await admin.auth.getUser(token);
      const uid = who?.user?.id;
      if (!uid) return json(res, 401, { error: "sign_in_required" });
      if (perUser.limited(uid)) return json(res, 429, { error: "too_fast" });
      // pictures this person had painted (kept under plan-images/u/<uid>/)
      const rt = runtime();
      try {
        const names = (await rt.list?.(`plan-images/u/${uid}`)) ?? [];
        if (names.length && rt.remove) await rt.remove(names.map((n) => `plan-images/u/${uid}/${n}`));
      } catch (e) { log("warn", "account_delete_files", { error: String((e as Error)?.message ?? e).slice(0, 200) }); }
      const { error } = await admin.auth.admin.deleteUser(uid);
      if (error) { log("error", "account_delete_failed", { code: error.code ?? error.status }); return json(res, 500, { error: "delete_failed" }); }
      log("info", "account_deleted", {});
      json(res, 200, { deleted: true });
    })().catch(() => json(res, 500, { error: "server" }));
  });
}
