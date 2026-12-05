// Bible Cinema audio, read-only. Nothing is ever generated here, so opening an episode costs no credits.
//   GET /api/cinema/<id>/manifest.json   the PUBLISHED version only (storage: cinema/<id>/published.json → v<n>/)
//   GET /api/cinema/<id>/episode.mp3     (with seeking)
//   GET /api/cinema/preview/<id>/…       on this computer only (dev server): the latest local render in
//                                        .data/cinema/<id>/v<n>/, for the owner's review before Gate 4. Never mounted
//                                        on the hosted server.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { runtime } from "./runtime";
import { sendBuffer } from "./http";
import { streamStored } from "./stream";
import { isHeldEpisode } from "../src/content/media-holds";
import { mediaProfile } from "./media-profile";

const ID = /^[A-Z0-9]{2,4}-\d{1,3}(-REF)?$/;
const FILES: Record<string, string> = { "manifest.json": "application/json", "episode.mp3": "audio/mpeg" };

/** small files (manifests) from memory, with ranges answered properly (416 for an impossible one) */
const send = (req: IncomingMessage, res: ServerResponse, data: Buffer, type: string, cache: string) => sendBuffer(req, res, data, type, cache, type === "audio/mpeg");
const notFound = (res: ServerResponse) => { res.statusCode = 404; res.setHeader("Content-Type", "application/json"); res.end('{"error":"not_available"}'); };
/** "nothing to play yet" is a normal answer for a manifest, not an error (the page shows the real availability) */
const unavailable = (res: ServerResponse, file: string) => {
  if (file !== "manifest.json") return notFound(res);
  res.statusCode = 200; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-cache"); res.end('{"available":false}');
};

/** the latest finished local render of an episode (not a placeholder proof) */
export function latestLocal(id: string, root = join(".data", "cinema")): string | null {
  const dir = join(root, id);
  if (!existsSync(dir)) return null;
  const vs = readdirSync(dir).filter((d) => /^v\d+$/.test(d) && existsSync(join(dir, d, "manifest.json"))).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)));
  return vs[0] ? join(dir, vs[0]) : null;
}

// published files kept in memory for a few minutes (the pointer is re-read every 5 minutes, so a new version shows up)
const mem = new Map<string, { data: Buffer | null; at: number }>();
const MEM_MAX = 8 * 1024 * 1024, FRESH = 5 * 60_000; // only pointers and manifests now; audio is streamed
async function cached(path: string, fresh = FRESH): Promise<Buffer | null> {
  const hit = mem.get(path);
  if (hit && Date.now() - hit.at < fresh) return hit.data;
  const data = await runtime().get(path);
  mem.set(path, { data, at: Date.now() });
  let size = 0;
  for (const [k, v] of [...mem].reverse()) { size += v.data?.length ?? 0; if (size > MEM_MAX) mem.delete(k); }
  return data;
}

async function published(req: IncomingMessage, res: ServerResponse, id: string, file: string) {
  // the pointer is tiny and says which version is live: re-read it every 30 s, so a new publish shows up quickly
  const pointer = await cached(`cinema/${id}/published.json`, 30_000);
  if (!pointer) return unavailable(res, file);
  const { version } = JSON.parse(pointer.toString("utf8")) as { version: number };
  if (!Number.isInteger(version) || version < 1) return notFound(res);
  if (file === "episode.mp3") {
    // streamed with the browser's Range header, never buffered whole (F16)
    if (!(await streamStored(req, res, `cinema/${id}/v${version}/${id}.mp3`, "audio/mpeg", "public, max-age=86400"))) notFound(res);
    return;
  }
  const data = await cached(`cinema/${id}/v${version}/${file}`);
  if (!data) return notFound(res);
  send(req, res, data, FILES[file], "no-cache");
}

function preview(req: IncomingMessage, res: ServerResponse, id: string, file: string) {
  const dir = latestLocal(id);
  const path = dir && join(dir, file === "episode.mp3" ? `${id}.mp3` : file);
  if (!path || !existsSync(path)) return unavailable(res, file);
  let data = readFileSync(path);
  if (file === "manifest.json") data = Buffer.from(JSON.stringify({ ...JSON.parse(data.toString("utf8")), preview: true }));
  send(req, res, data, FILES[file], "no-store");
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountCinema(mount: (path: string, fn: Mw) => void, opts: { preview: boolean }) {
  mount("/api/cinema", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const parts = (req.url ?? "/").split("?")[0].split("/").filter(Boolean);
    const isPreview = parts[0] === "preview";
    const [id, file] = isPreview ? parts.slice(1) : parts;
    if (!id || !ID.test(id) || !file || !FILES[file]) return notFound(res);
    if (isPreview) return opts.preview ? preview(req, res, id, file) : unavailable(res, file);
    // held back until their rights are confirmed, for this server's media profile (src/content/media-holds.ts)
    if (isHeldEpisode(id, mediaProfile())) return unavailable(res, file);
    published(req, res, id, file).catch(() => notFound(res));
  });
}
