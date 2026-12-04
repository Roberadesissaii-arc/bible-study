// Serves the built site (dist/) for the hosted server. Rules:
//   - a path that can't be decoded is a 400 (never an exception that stops the server)
//   - a path must resolve INSIDE dist/ (resolved-path containment, not a string prefix), otherwise 403
//   - a missing file that looks like a file (has an extension, or lives under /assets/) is a real 404, never the app's HTML
//   - anything else is one of the app's own routes and gets index.html
//   - precompressed copies (file.br / file.gz, written by scripts/precompress.mjs) are sent when the browser accepts them
import { existsSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { securityHeaders, sendBuffer } from "./http";

export const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg",
};
/** always revalidated, so a new build's page, service worker and manifest reach installed apps at once */
const FRESH = new Set(["/sw.js", "/sw-push.js", "/manifest.webmanifest"]);
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".svg", ".txt", ".xml", ".webmanifest"]);

/** The file a URL path names inside `root`, or why not. Exported for the tests. */
export function resolveInside(root: string, urlPath: string): { file: string } | { status: 400 | 403 } {
  let path: string;
  try { path = decodeURIComponent(urlPath); } catch { return { status: 400 }; }
  if (path.includes("\0")) return { status: 400 };
  const base = resolve(root), file = resolve(base, "." + (path.startsWith("/") ? path : "/" + path));
  const rel = relative(base, file);
  if (rel === "" ) return { file: base };
  if (rel.startsWith("..") || isAbsolute(rel) || rel.split(sep).includes("..")) return { status: 403 };
  return { file };
}

const isFile = (f: string) => { try { return existsSync(f) && statSync(f).isFile(); } catch { return false; } };
/** true for paths that name a file (the app's routes have no extension and never live under /assets/) */
export const looksLikeFile = (p: string) => p.startsWith("/assets/") || /\.[a-z0-9]{1,8}$/i.test(p);

export function serveStatic(root: string, req: IncomingMessage, res: ServerResponse, env: Record<string, string | undefined> = process.env) {
  const urlPath = (req.url ?? "/").split("?")[0] || "/";
  const headers = securityHeaders(env);
  if (urlPath === "/tv" || urlPath.startsWith("/tv/")) {
    // the Chromecast receiver page talks to the Cast runtime on the device
    headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace("connect-src ", "connect-src ws://localhost:* http://localhost:* ");
  }
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  const found = resolveInside(root, urlPath);
  if ("status" in found) { res.statusCode = found.status; res.setHeader("Content-Type", "text/plain; charset=utf-8"); return res.end(found.status === 400 ? "Bad request" : "Forbidden"); }
  let file = found.file;
  if (!isFile(file)) {
    if (looksLikeFile(urlPath)) {
      res.statusCode = 404; res.setHeader("Content-Type", "text/plain; charset=utf-8"); res.setHeader("Cache-Control", "no-store");
      return res.end("Not found");
    }
    file = resolve(root, "index.html"); // the app's own routes
  }
  const ext = extname(file);
  res.setHeader("Content-Type", TYPES[ext] ?? "application/octet-stream");
  res.setHeader("Cache-Control", ext === ".html" || FRESH.has(urlPath) ? "no-cache" : urlPath.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=2592000");
  let body = file;
  if (COMPRESSIBLE.has(ext)) {
    res.setHeader("Vary", "Accept-Encoding");
    const accept = String(req.headers["accept-encoding"] ?? "");
    if (/\bbr\b/.test(accept) && isFile(file + ".br")) { body = file + ".br"; res.setHeader("Content-Encoding", "br"); }
    else if (/\bgzip\b/.test(accept) && isFile(file + ".gz")) { body = file + ".gz"; res.setHeader("Content-Encoding", "gzip"); }
  }
  const data = readFileSync(body);
  if (ext === ".mp3" && urlPath.startsWith("/plan-audio/")) {
    return sendBuffer(req, res, data, "audio/mpeg", "public, max-age=86400");
  }
  res.setHeader("Content-Length", String(data.length));
  res.end(req.method === "HEAD" ? undefined : data);
}
