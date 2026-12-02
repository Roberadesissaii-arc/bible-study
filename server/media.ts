// Generated media: reporting and removal (audit F13).
//   POST   /api/media/report                 { url, reason }  — anyone signed in (guests too) reports a voice clip or
//                                            picture; kept in server_records `media-report/…` for the owner
//   DELETE /api/plan-image/u/<owner>/<id>    the picture's OWNER removes it (their sign-in token must be that owner)
// The owner takes reported media down with scripts/media-takedown.mts (it deletes the file; viewers then get 404).
import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { runtime, sameOrigin } from "./runtime";
import { bodyError, readBody, sendJson as json, windowLimiter } from "./http";
import { log } from "./log";

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
/** the media addresses that can be reported: this app's own voice clips and pictures, nothing else */
export const REPORTABLE = /^\/api\/(voice\/[a-f0-9]{24}\.mp3|plan-image\/(u\/[a-z0-9-]{1,64}\/)?my-[a-z0-9-]{3,64})$/;
const perUser = windowLimiter(10, 60 * 60_000);

/** who is asking: their user id from the sign-in token (hosted), "owner" on this computer, or null */
async function caller(req: IncomingMessage): Promise<string | null> {
  const rt = runtime();
  const w = await rt.who(req.headers.authorization as string | undefined);
  if (w) return w.uid;
  return rt.requireUser ? null : "owner";
}

export function mountMedia(mount: (path: string, fn: Mw) => void) {
  mount("/api/media/report", (req, res, next) => {
    if (req.method !== "POST") return next();
    void (async () => {
      if (!sameOrigin(req)) return json(res, 403, { error: "forbidden" });
      let input: { url?: unknown; reason?: unknown };
      try { input = JSON.parse(await readBody(req, 4_000)); } catch (e) { return e instanceof SyntaxError ? json(res, 400, { error: "bad_json" }) : bodyError(res, e); }
      let path = "";
      try { path = new URL(String(input?.url ?? ""), "http://x").pathname; } catch { /* invalid */ }
      if (!REPORTABLE.test(path)) return json(res, 400, { error: "not_reportable" });
      const reason = typeof input.reason === "string" ? input.reason.replace(/\s+/g, " ").trim().slice(0, 500) : "";
      const uid = await caller(req);
      if (!uid) return json(res, 401, { error: "sign_in_required" });
      if (perUser.limited(uid)) return json(res, 429, { error: "too_fast" });
      await runtime().saveRecord(`media-report/${new Date().toISOString().slice(0, 10)}-${randomUUID()}`, { path, reason, by: uid, at: new Date().toISOString() });
      log("warn", "media_reported", { path });
      json(res, 202, { reported: true });
    })().catch(() => json(res, 500, { error: "server" }));
  });
}

/** DELETE /api/plan-image/u/<owner>/<id>: only the owner of that folder may remove their picture */
export async function deleteOwnPicture(req: IncomingMessage, res: ServerResponse, owner: string, id: string) {
  if (!sameOrigin(req)) return json(res, 403, { error: "forbidden" });
  const uid = await caller(req);
  if (!uid) return json(res, 401, { error: "sign_in_required" });
  if (uid.toLowerCase() !== owner) return json(res, 403, { error: "not_owner" });
  const rt = runtime();
  const names = (await rt.list?.(`plan-images/u/${owner}`)) ?? [];
  const mine = names.filter((n) => n.replace(/\.(jpg|png|webp)$/, "") === id).map((n) => `plan-images/u/${owner}/${n}`);
  if (!mine.length) return json(res, 404, { error: "not_found" });
  if (!rt.remove) return json(res, 501, { error: "not_supported" });
  await rt.remove(mine);
  json(res, 200, { deleted: mine.length });
}
