// Cover pictures for plans the Study Guide creates, painted by xAI's image model (grok-imagine-image-2.0) in the
// app's own illustration style. Served by Vite (dev and preview) and by the hosted server (server/prod.ts):
//   POST /api/plan-image        { id, scene }  → paints and stores the cover, returns { url }
//   GET  /api/plan-image/<id>   → the stored picture
// The key stays on the server (XAI_API_KEY in .env.local) and is never logged or sent to the page.
// Protections: same-origin only, signed-in users only when hosted, a strict id and length check, one picture per plan,
// a per-minute rate limit, a per-person daily limit and an overall daily cap. Pictures are kept by the runtime
// (.data/ on this computer, Cloud Storage when hosted).
import type { IncomingMessage, ServerResponse } from "node:http";
import { admit, readText, runtime, today } from "./runtime";

export const IMAGE_MODEL = "grok-imagine-image-2.0";
const ENDPOINT = "https://api.x.ai/v1/images/generations";
const DAILY_CAP = 25;
const ID = /^my-[a-z0-9-]{3,64}$/;

/** The house style: the same warm, painterly look as the app's people, scenes and book covers. */
export const PLAN_STYLE =
  "Style: a richly detailed, warm digital painting in the manner of a modern illustrated Bible — painterly brushwork with fine detail, " +
  "historically grounded ancient Near Eastern setting (clothing, architecture, landscape and objects of the biblical period), " +
  "golden-hour or lamplit light, soft atmospheric depth, a rich earthy palette of ochre, sand, olive, terracotta and dusky sky blue, " +
  "expressive and reverent faces, one clear focal subject placed in the right half of the frame, cinematic wide composition with a calmer, darker left side (sky, land or shadow) where a title will sit. " +
  "Absolutely no text, letters, numbers, captions, logos, borders or watermarks anywhere in the image.";

export function scenePrompt(scene: string) { return `${scene.trim().replace(/\s+/g, " ").slice(0, 700)} ${PLAN_STYLE}`; }

const hits = new Map<string, number[]>();
const limited = (who: string) => { const now = Date.now(), r = (hits.get(who) ?? []).filter((t) => now - t < 60_000); if (r.length >= 4) return true; r.push(now); hits.set(who, r); return false; };
type Ledger = { day: string; count: number };
const readLedger = async (): Promise<Ledger> => { const l = await runtime().record<Ledger>("pictures-ledger"); return l?.day === today() ? l : { day: today(), count: 0 }; };
const json = (res: ServerResponse, status: number, o: unknown) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); };
/** the stored picture for an id, whichever format it came in */
async function fileFor(id: string) { for (const ext of ["jpg", "png", "webp"]) if (await runtime().has(`plan-images/${id}.${ext}`)) return `${id}.${ext}`; return undefined; }
const kind = (b: Buffer) => (b[0] === 0x89 && b[1] === 0x50 ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b.slice(8, 12).toString() === "WEBP" ? "webp" : null);
const body = (req: IncomingMessage) => readText(req, 20_000);

/** one provider request per plan at a time: a repeat request waits for the first and gets its result */
const pending = new Map<string, Promise<{ status: number; body: unknown }>>();

async function paint(req: IncomingMessage, res: ServerResponse, env: Record<string, string>) {
  const key = env.XAI_API_KEY;
  if (!key) return json(res, 503, { error: "not_configured" });
  if (limited(req.socket.remoteAddress ?? "local")) return json(res, 429, { error: "rate_limited" });
  let input: { id?: unknown; scene?: unknown };
  try { input = JSON.parse(await body(req)); } catch { return json(res, 400, { error: "bad_json" }); }
  const id = typeof input.id === "string" ? input.id : "", scene = typeof input.scene === "string" ? input.scene : "";
  if (!ID.test(id) || scene.trim().length < 12) return json(res, 400, { error: "bad_request" });
  const have = await fileFor(id);
  if (have) return json(res, 200, { url: `/api/plan-image/${id}?v=${have.split(".").pop()}` });
  if (!pending.has(id)) { const ok = await admit(req, "pictures", 1); if ("error" in ok) return json(res, ok.status, { error: ok.error }); }
  let job = pending.get(id);
  if (!job) { job = generate(id, scene, key).finally(() => pending.delete(id)); pending.set(id, job); }
  const out = await job;
  return json(res, out.status, out.body);
}

async function generate(id: string, scene: string, key: string): Promise<{ status: number; body: unknown }> {
  const r = (status: number, body: unknown) => ({ status, body });
  const ledger = await readLedger();
  if (ledger.count >= DAILY_CAP) return r(429, { error: "daily_cap" });
  await runtime().saveRecord("pictures-ledger", { ...ledger, count: ledger.count + 1 }); // counted before sending: an interrupted request is never silently replayed

  let up: Response;
  try {
    up = await fetch(ENDPOINT, {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: IMAGE_MODEL, prompt: scenePrompt(scene), aspect_ratio: "16:9", resolution: "1k", quality: "medium", response_format: "b64_json", n: 1 }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch { return r(504, { error: "timeout" }); }
  if (up.status === 401 || up.status === 403) return r(502, { error: "auth" });
  if (up.status === 402) return r(502, { error: "quota" });
  if (up.status === 429) return r(429, { error: "provider_busy" });
  if (!up.ok) return r(502, { error: "failed" });
  const data = (await up.json().catch(() => null)) as { data?: { b64_json?: string }[] } | null;
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) return r(502, { error: "no_image" });
  const bytes = Buffer.from(b64, "base64"), ext = kind(bytes);
  if (!ext) return r(502, { error: "invalid_image" });
  await runtime().put(`plan-images/${id}.${ext}`, bytes, ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
  return r(200, { url: `/api/plan-image/${id}?v=${ext}` });
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  const id = decodeURIComponent((req.url ?? "").replace(/^\//, "").split("?")[0]);
  const f = ID.test(id) ? await fileFor(id) : undefined;
  const data = f ? await runtime().get(`plan-images/${f}`) : null;
  if (!f || !data) { res.statusCode = 404; return res.end(); }
  const ext = f.split(".").pop();
  res.setHeader("Content-Type", ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.end(data);
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountPlanImages(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/plan-image", (req, res, next) => {
    const sub = (req.url ?? "/").split("?")[0];
    if (req.method === "POST" && (sub === "/" || sub === "")) { paint(req, res, env).catch(() => json(res, 500, { error: "server" })); return; }
    if (req.method === "GET" && sub.length > 1) { serve(req, res).catch(() => { res.statusCode = 500; res.end(); }); return; }
    next();
  });
}
