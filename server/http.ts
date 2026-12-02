// Small HTTP helpers shared by every route: security headers, request bodies with a hard size limit, byte ranges,
// client addresses behind a proxy, and in-memory sliding windows that clean up after themselves.
import type { IncomingMessage, ServerResponse } from "node:http";

/** Thrown by readBody when the body is bigger than allowed; routes answer 413. */
export class BodyTooLarge extends Error { status = 413; constructor() { super("body_too_large"); } }

/** The request body as text, at most `max` bytes. Rejects with BodyTooLarge as soon as the limit is passed (checking
 *  Content-Length first), so an oversized request never leaves a promise or connection hanging. */
export function readBody(req: IncomingMessage, max: number): Promise<string> {
  const raw = (req as unknown as { rawBody?: Buffer }).rawBody;
  if (raw) return raw.length > max ? Promise.reject(new BodyTooLarge()) : Promise.resolve(raw.toString("utf8"));
  const declared = Number(req.headers["content-length"]);
  if (Number.isFinite(declared) && declared > max) { req.resume(); return Promise.reject(new BodyTooLarge()); }
  return new Promise((ok, bad) => {
    const parts: Buffer[] = []; let size = 0, done = false;
    const finish = (fn: () => void) => { if (!done) { done = true; fn(); } };
    req.on("data", (c: Buffer) => {
      if (done) return;
      size += c.length;
      if (size > max) { finish(() => bad(new BodyTooLarge())); req.removeAllListeners("data"); req.resume(); return; }
      parts.push(c);
    });
    req.on("end", () => finish(() => ok(Buffer.concat(parts).toString("utf8"))));
    req.on("error", (e) => finish(() => bad(e)));
    req.on("close", () => finish(() => bad(new Error("aborted"))));
  });
}

export const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  if (res.headersSent) { res.end(); return; }
  res.statusCode = status; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(body));
};
/** Answers 413 for an oversized body, 400 for anything else that went wrong while reading it. */
export const bodyError = (res: ServerResponse, e: unknown) =>
  e instanceof BodyTooLarge ? sendJson(res, 413, { error: "too_large" }) : sendJson(res, 400, { error: "bad_body" });

/** Parses one `bytes=a-b` range for a file of `size` bytes. null: no (usable) Range header, send everything;
 *  "invalid": answer 416. Suffix ranges (`bytes=-500`) are supported. */
export function parseRange(header: string | undefined, size: number): { start: number; end: number } | null | "invalid" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return "invalid";
  let start: number, end: number;
  if (!m[1]) { const n = Number(m[2]); if (n === 0) return "invalid"; start = Math.max(0, size - n); end = size - 1; }
  else { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return "invalid";
  return { start, end };
}

/** Sends a buffer, honouring a Range header (206, or 416 for an impossible range). */
export function sendBuffer(req: IncomingMessage, res: ServerResponse, data: Buffer, type: string, cache: string, ranges = true) {
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", cache);
  if (ranges) res.setHeader("Accept-Ranges", "bytes");
  const size = data.length, r = ranges ? parseRange(req.headers.range as string | undefined, size) : null;
  if (r === "invalid") { res.statusCode = 416; res.setHeader("Content-Range", `bytes */${size}`); return res.end(); }
  if (r) {
    res.statusCode = 206; res.setHeader("Content-Range", `bytes ${r.start}-${r.end}/${size}`); res.setHeader("Content-Length", String(r.end - r.start + 1));
    return res.end(req.method === "HEAD" ? undefined : data.subarray(r.start, r.end + 1));
  }
  res.setHeader("Content-Length", String(size));
  res.end(req.method === "HEAD" ? undefined : data);
}

const isLoopback = (a: string) => a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
export const fromLoopback = (req: IncomingMessage) => isLoopback(req.socket.remoteAddress ?? "");

/** The visitor's address. Forwarded headers are trusted only when TRUST_PROXY_HOPS says how many proxies sit in
 *  front of the server (Render: set automatically to 1 when RENDER is set): the address the last trusted proxy saw is
 *  the entry that many places from the right of X-Forwarded-For. Anything a client writes further left is ignored. */
export function clientIp(req: IncomingMessage, env: Record<string, string | undefined> = process.env): string {
  const socket = req.socket.remoteAddress ?? "unknown";
  const hops = Number(env.TRUST_PROXY_HOPS ?? (env.RENDER ? "1" : "0"));
  if (!Number.isInteger(hops) || hops < 1) return socket;
  const list = String(req.headers["x-forwarded-for"] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.length >= hops ? list[list.length - hops] : socket;
}

/** A sliding one-minute window per key that removes stale keys as it goes (never grows without bound). */
export function windowLimiter(perWindow: number, windowMs = 60_000, maxKeys = 50_000) {
  const hits = new Map<string, number[]>();
  let lastSweep = -Infinity;
  const sweep = (now: number) => {
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] >= windowMs) hits.delete(k);
    lastSweep = now;
  };
  return {
    /** true when the key is over the limit (the hit is not recorded then) */
    limited(key: string, now = Date.now()): boolean {
      if (now - lastSweep > windowMs || hits.size > maxKeys) sweep(now);
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= perWindow) { hits.set(key, recent); return true; }
      recent.push(now); hits.set(key, recent); return false;
    },
    size: () => hits.size,
    sweep,
  };
}

/** Headers for every response. CSP: the app's own files, the Supabase project (REST + Realtime), Google Cast's sender
 *  and receiver scripts (www.gstatic.com), https pictures (account photos), blob/data for generated audio and canvases. */
export function securityHeaders(env: Record<string, string | undefined> = process.env): Record<string, string> {
  const supa = (env.VITE_SUPABASE_URL || env.SUPABASE_URL || "").replace(/\/+$/, "");
  const supaWs = supa.replace(/^http/, "ws");
  const connect = ["'self'", supa, supaWs, "https://www.gstatic.com"].filter(Boolean).join(" ");
  const csp = [
    "default-src 'self'",
    "script-src 'self' https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `media-src 'self' blob: data:${supa ? " " + supa : ""}`,
    `connect-src ${connect}`,
    "worker-src 'self' blob:",
    "frame-src 'self' https://www.gstatic.com",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  };
}
