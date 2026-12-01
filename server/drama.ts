// Serves the audio dramas made by scripts/drama-make.ts from storage (Supabase's media bucket when hosted):
//   GET /api/drama/DAN-3.json   when each scene and verse starts
//   GET /api/drama/DAN-3.mp3    the audio (with seeking)
//   GET /api/teaching/<id>.mp3  a teaching (teachings/<id>.mp3)
// Nothing is made here, so playing costs nothing; recently played files are kept in memory.
import type { IncomingMessage, ServerResponse } from "node:http";
import { runtime } from "./runtime";

const NAME = /^[A-Z0-9]{3}-\d{1,3}\.(mp3|json)$/;
// kept for 5 minutes, so a drama that is made again is picked up without restarting the server
const mem = new Map<string, { data: Buffer; at: number }>();
const MEM_MAX = 80 * 1024 * 1024, FRESH = 5 * 60_000;
let memSize = 0;

async function file(name: string, dir = "drama"): Promise<Buffer | null> {
  const key = `${dir}/${name}`, hit = mem.get(key);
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
  const data = pattern.test(name) ? await file(name, dir) : null;
  if (!data) { res.statusCode = 404; return res.end(); }
  const json = name.endsWith(".json");
  res.setHeader("Content-Type", json ? "application/json" : "audio/mpeg");
  // the timings may be remade with the audio, so they are re-checked; the audio is cached by the browser for a day
  res.setHeader("Cache-Control", json ? "no-cache" : "public, max-age=86400");
  res.setHeader("Accept-Ranges", "bytes");
  const size = data.length, range = /bytes=(\d*)-(\d*)/.exec(String(req.headers.range ?? ""));
  if (range && !json) {
    const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.statusCode = 206; res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`); res.setHeader("Content-Length", String(end - start + 1));
    return res.end(data.subarray(start, end + 1));
  }
  res.setHeader("Content-Length", String(size));
  res.end(data);
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountDrama(mount: (path: string, fn: Mw) => void) {
  mount("/api/drama", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    serve(req, res).catch(() => { res.statusCode = 500; res.end(); });
  });
  // teachings (src/content/teachings.ts), recorded by scripts/teaching-make.mts:  GET /api/teaching/<id>.mp3
  mount("/api/teaching", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    serve(req, res, "teachings", /^[a-z0-9-]{3,80}\.mp3$/).catch(() => { res.statusCode = 500; res.end(); });
  });
}
