// Serves the audio dramas made by scripts/drama-make.ts from storage (Supabase's media bucket when hosted):
//   GET /api/drama/DAN-3.json   when each scene and verse starts
//   GET /api/drama/DAN-3.mp3    the audio (with seeking; streamed, never buffered whole when hosted)
//   GET /api/teaching/<id>.mp3  a teaching (teachings/<id>.mp3)
//   GET /api/podcast/<id>.mp3   a podcast episode (podcasts/<id>.mp3)
//   GET /api/schedule           the server's clock and the teachings' opening times (never cached)
// Nothing is made here, so playing costs nothing. The small timing files are kept in memory for 5 minutes.
import type { IncomingMessage, ServerResponse } from "node:http";
import { runtime } from "./runtime";
import { sendBuffer, sendJson } from "./http";
import { streamStored } from "./stream";
import { HELD_TEACHINGS, isHeldDrama } from "../src/content/media-holds";
import { mediaProfile } from "./media-profile";
import { isTeachingOpen, TEACHING_OPENS } from "../src/content/teaching-schedule";

const NAME = /^[A-Z0-9]{3}-\d{1,3}\.(mp3|json)$/;
// timing files kept for 5 minutes, so a drama that is made again is picked up without restarting the server
const mem = new Map<string, { data: Buffer; at: number }>();
const MEM_MAX = 8 * 1024 * 1024, FRESH = 5 * 60_000;
let memSize = 0;

async function small(key: string): Promise<Buffer | null> {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < FRESH) return hit.data;
  const data = await runtime().get(key);
  if (hit) { mem.delete(key); memSize -= hit.data.length; }
  if (!data) return null;
  mem.set(key, { data, at: Date.now() }); memSize += data.length;
  for (const [k, v] of mem) { if (memSize <= MEM_MAX) break; mem.delete(k); memSize -= v.data.length; }
  return data;
}

async function serve(req: IncomingMessage, res: ServerResponse, dir = "drama", pattern = NAME) {
  const name = (req.url ?? "").replace(/^\//, "").split("?")[0];
  const notFound = () => { res.statusCode = 404; res.end(); };
  if (!pattern.test(name)) return notFound();
  // held back until their rights are confirmed, for this server's media profile (src/content/media-holds.ts)
  const id = name.replace(/\.(mp3|json)$/, "");
  if (dir === "drama" ? isHeldDrama(id, mediaProfile()) : HELD_TEACHINGS.has(id)) return notFound();
  // a scheduled teaching is refused until it opens (src/content/teaching-schedule.ts)
  if (dir === "teachings" && !isTeachingOpen(id)) return notFound();
  if (name.endsWith(".json")) {
    const data = await small(`${dir}/${name}`);
    if (!data) return notFound();
    // the timings may be remade with the audio, so they are re-checked
    return sendBuffer(req, res, data, "application/json", "no-cache", false);
  }
  // the audio is cached by the browser for a day
  if (!(await streamStored(req, res, `${dir}/${name}`, "audio/mpeg", "public, max-age=86400"))) notFound();
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountDrama(mount: (path: string, fn: Mw) => void) {
  mount("/api/drama", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    serve(req, res).catch(() => { if (!res.headersSent) res.statusCode = 500; res.end(); });
  });
  // teachings (src/content/teachings.ts), recorded by scripts/teaching-make.mts:  GET /api/teaching/<id>.mp3
  mount("/api/teaching", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    serve(req, res, "teachings", /^[a-z0-9-]{3,80}\.mp3$/).catch(() => { if (!res.headersSent) res.statusCode = 500; res.end(); });
  });
  // The Teachings page locks and opens scheduled teachings by this clock, not the device's, which may be wrong (audit
  // F05). The opening times come with it, so a page still running an older build follows the server's schedule.
  mount("/api/schedule", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    res.setHeader("Cache-Control", "no-store");
    sendJson(res, 200, { now: Date.now(), opens: TEACHING_OPENS });
  });
  // podcast episodes (src/content/teachings.ts, PODCAST_EPISODES), added by scripts/teaching-import.mts --podcast:  GET /api/podcast/<id>.mp3
  mount("/api/podcast", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    serve(req, res, "podcasts", /^[a-z0-9-]{3,80}\.mp3$/).catch(() => { if (!res.headersSent) res.statusCode = 500; res.end(); });
  });
}
