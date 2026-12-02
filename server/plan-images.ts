// Cover pictures for plans the Study Guide creates and picture cards on the canvas, painted by xAI's image model
// (grok-imagine-image-2.0) in the app's own illustration style. Served by Vite (dev and preview) and by the hosted server:
//   POST /api/plan-image        { id, scene }  → paints and stores the cover, returns { url }
//   GET  /api/plan-image/u/<owner>/<id>   → a stored picture (new pictures are kept per person)
//   GET  /api/plan-image/<id>             → a picture painted before pictures were kept per person
// The key stays on the server (XAI_API_KEY in .env.local) and is never logged or sent to the page.
// Protections: same-origin only, signed-in real accounts only when hosted, a strict id and length check, one picture per
// person and id, the per-person burst and daily limit (atomic), and a site-wide daily picture budget (XAI_DAILY_IMAGES,
// zero = off when hosted; reserved atomically before each paid request). Each new picture records who asked for it
// (server_records `picture-owner/<file>`) so it can be found and removed on request; deleting an account removes them.
import type { IncomingMessage, ServerResponse } from "node:http";
import { admit, runtime } from "./runtime";
import { bodyError, readBody, sendBuffer, sendJson as json } from "./http";
import { release, reserve } from "./budget";
import { screen } from "./moderation";
import { deleteOwnPicture } from "./media";

export const IMAGE_MODEL = "grok-imagine-image-2.0";
const ENDPOINT = "https://api.x.ai/v1/images/generations";
const ID = /^my-[a-z0-9-]{3,64}$/;
const OWNER = /^[a-z0-9-]{1,64}$/;

/** The house style: the same warm, painterly look as the app's people, scenes and book covers. */
export const PLAN_STYLE =
  "Style: a richly detailed, warm digital painting in the manner of a modern illustrated Bible — painterly brushwork with fine detail, " +
  "historically grounded ancient Near Eastern setting (clothing, architecture, landscape and objects of the biblical period), " +
  "golden-hour or lamplit light, soft atmospheric depth, a rich earthy palette of ochre, sand, olive, terracotta and dusky sky blue, " +
  "expressive and reverent faces, one clear focal subject placed in the right half of the frame, cinematic wide composition with a calmer, darker left side (sky, land or shadow) where a title will sit. " +
  "Absolutely no text, letters, numbers, captions, logos, borders or watermarks anywhere in the image. " +
  "Reverent and family-friendly: no gore, nudity, sexual content, hateful symbols, real living people or modern brands.";

export function scenePrompt(scene: string) { return `${scene.trim().replace(/\s+/g, " ").slice(0, 700)} ${PLAN_STYLE}`; }

const json500 = (res: ServerResponse) => json(res, 500, { error: "server" });
/** where a person's picture is kept (uid "owner" on this computer) */
const folder = (uid: string) => `plan-images/u/${uid.toLowerCase().replace(/[^a-z0-9-]/g, "")}`;
/** the stored picture for an id in a folder, whichever format it came in */
async function fileIn(dir: string, id: string) { for (const ext of ["jpg", "png", "webp"]) if (await runtime().has(`${dir}/${id}.${ext}`)) return `${id}.${ext}`; return undefined; }
const kind = (b: Buffer) => (b[0] === 0x89 && b[1] === 0x50 ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b.slice(8, 12).toString() === "WEBP" ? "webp" : null);
const urlFor = (uid: string, file: string) => `/api/plan-image/u/${folder(uid).split("/").pop()}/${file.replace(/\.(jpg|png|webp)$/, "")}?v=${file.split(".").pop()}`;

/** one provider request per picture at a time: a repeat request waits for the first and gets its result */
const pending = new Map<string, Promise<{ status: number; body: unknown }>>();

async function paint(req: IncomingMessage, res: ServerResponse, env: Record<string, string>) {
  const key = env.XAI_API_KEY;
  if (!key) return json(res, 503, { error: "not_configured" });
  let input: { id?: unknown; scene?: unknown };
  try { input = JSON.parse(await readBody(req, 20_000)); } catch (e) { return e instanceof SyntaxError ? json(res, 400, { error: "bad_json" }) : bodyError(res, e); }
  const id = typeof input?.id === "string" ? input.id : "", scene = typeof input?.scene === "string" ? input.scene : "";
  if (!ID.test(id) || scene.trim().length < 12 || scene.length > 4000) return json(res, 400, { error: "bad_request" });
  // screened before anything is counted or paid for (F13)
  const ok0 = screen(scene, "picture");
  if (!ok0.ok) return json(res, 422, { error: "content_not_allowed", reason: ok0.reason });
  const ok = await admit(req, "pictures", 1, env);
  if ("error" in ok) return json(res, ok.status, { error: ok.error, limit: ok.limit });
  const dir = folder(ok.uid), have = await fileIn(dir, id);
  if (have) return json(res, 200, { url: urlFor(ok.uid, have) });
  const jobKey = `${dir}/${id}`;
  let job = pending.get(jobKey);
  if (!job) { job = generate(dir, ok.uid, id, scene, key, env).finally(() => pending.delete(jobKey)); pending.set(jobKey, job); }
  const out = await job;
  return json(res, out.status, out.body);
}

async function generate(dir: string, uid: string, id: string, scene: string, key: string, env: Record<string, string>): Promise<{ status: number; body: unknown }> {
  const r = (status: number, body: unknown) => ({ status, body });
  // site-wide picture budget, reserved before sending: an interrupted request is never silently replayed
  const budget = await reserve(env, "xai", 1);
  if (!budget) return r(429, { error: "daily_cap" });
  let up: Response;
  try {
    up = await fetch(env.XAI_ENDPOINT || ENDPOINT, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: IMAGE_MODEL, prompt: scenePrompt(scene), aspect_ratio: "16:9", resolution: "1k", quality: "medium", response_format: "b64_json", n: 1 }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch { return r(504, { error: "timeout" }); }
  if (up.status === 401 || up.status === 403) { await release(budget); return r(502, { error: "auth" }); }
  if (up.status === 402) { await release(budget); return r(502, { error: "quota" }); }
  if (up.status === 429) { await release(budget); return r(429, { error: "provider_busy" }); }
  if (!up.ok) return r(502, { error: "failed" });
  const data = (await up.json().catch(() => null)) as { data?: { b64_json?: string }[] } | null;
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) return r(502, { error: "no_image" });
  const bytes = Buffer.from(b64, "base64"), ext = kind(bytes);
  if (!ext) return r(502, { error: "invalid_image" });
  const file = `${id}.${ext}`;
  await runtime().put(`${dir}/${file}`, bytes, ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
  await runtime().saveRecord(`picture-owner/${dir.split("/").pop()}/${id}`, { uid, at: new Date().toISOString(), chars: scene.length }).catch(() => {});
  return r(200, { url: urlFor(uid, file) });
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  let parts: string[];
  try { parts = decodeURIComponent((req.url ?? "").split("?")[0]).split("/").filter(Boolean); } catch { res.statusCode = 400; return res.end(); }
  let path: string | undefined;
  if (parts.length === 3 && parts[0] === "u" && OWNER.test(parts[1]) && ID.test(parts[2])) {
    const f = await fileIn(`plan-images/u/${parts[1]}`, parts[2]);
    if (f) path = `plan-images/u/${parts[1]}/${f}`;
  } else if (parts.length === 1 && ID.test(parts[0])) {
    const f = await fileIn("plan-images", parts[0]); // pictures painted before they were kept per person
    if (f) path = `plan-images/${f}`;
  }
  const data = path ? await runtime().get(path) : null;
  if (!path || !data) { res.statusCode = 404; return res.end(); }
  const ext = path.split(".").pop();
  sendBuffer(req, res, data, ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg", "public, max-age=31536000, immutable", false);
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountPlanImages(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/plan-image", (req, res, next) => {
    const sub = (req.url ?? "/").split("?")[0];
    if (req.method === "POST" && (sub === "/" || sub === "")) { paint(req, res, env).catch(() => json500(res)); return; }
    if ((req.method === "GET" || req.method === "HEAD") && sub.length > 1) { serve(req, res).catch(() => { res.statusCode = 500; res.end(); }); return; }
    const del = /^\/u\/([a-z0-9-]{1,64})\/(my-[a-z0-9-]{3,64})$/.exec(sub);
    if (req.method === "DELETE" && del) { deleteOwnPicture(req, res, del[1], del[2]).catch(() => json500(res)); return; }
    next();
  });
}
