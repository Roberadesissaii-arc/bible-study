// Streams a stored audio file to the browser without holding it in memory (audit F16). Hosted: the server asks Supabase
// Storage for a short-lived signed address and forwards the browser's Range header, piping the bytes straight through,
// so seeking still works and a 12 MB episode never sits in the 512 MB instance. On this computer (no signed addresses)
// the file is read and sliced as before. Impossible ranges are answered 416 either way.
import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { runtime } from "./runtime";
import { parseRange, sendBuffer } from "./http";

const signed = new Map<string, { url: string; until: number }>();
async function signedFor(path: string): Promise<string | null> {
  const hit = signed.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  const url = await runtime().signedUrl?.(path, 3600);
  if (!url) return null;
  if (signed.size > 5000) for (const [k, v] of signed) if (v.until <= Date.now()) signed.delete(k);
  signed.set(path, { url, until: Date.now() + 50 * 60_000 }); // reused for 50 of its 60 minutes
  return url;
}

/** Sends `path` from storage. Returns false when it doesn't exist (the caller answers 404). */
export async function streamStored(req: IncomingMessage, res: ServerResponse, path: string, type: string, cache: string): Promise<boolean> {
  const url = runtime().signedUrl ? await signedFor(path) : null;
  if (!url) {
    const data = await runtime().get(path);
    if (!data) return false;
    sendBuffer(req, res, data, type, cache);
    return true;
  }
  const range = req.headers.range as string | undefined;
  // check the shape of the range ourselves: a malformed one is a 416 without asking storage
  if (range && parseRange(range, Number.MAX_SAFE_INTEGER) === "invalid") {
    res.statusCode = 416; res.setHeader("Content-Range", "bytes */*"); res.end(); return true;
  }
  const up = await fetch(url, { method: req.method === "HEAD" ? "HEAD" : "GET", headers: range ? { Range: range } : {}, signal: AbortSignal.timeout(30_000) });
  if (up.status === 400 || up.status === 404) { signed.delete(path); await up.body?.cancel().catch(() => {}); return false; }
  if (up.status === 416) {
    res.statusCode = 416; res.setHeader("Content-Range", up.headers.get("content-range") ?? "bytes */*"); await up.body?.cancel().catch(() => {}); res.end(); return true;
  }
  if (!up.ok) { signed.delete(path); await up.body?.cancel().catch(() => {}); res.statusCode = 502; res.end(); return true; }
  res.statusCode = up.status; // 200 or 206
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", cache);
  res.setHeader("Accept-Ranges", "bytes");
  for (const h of ["content-length", "content-range"]) { const v = up.headers.get(h); if (v) res.setHeader(h, v); }
  if (req.method === "HEAD" || !up.body) { res.end(); return true; }
  const body = Readable.fromWeb(up.body as import("node:stream/web").ReadableStream);
  req.on("close", () => body.destroy());
  body.on("error", () => res.destroy());
  body.pipe(res);
  return true;
}
