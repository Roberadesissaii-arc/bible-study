// The production server: serves the built site (dist/) and the /api routes from one Node process.
//   npm run build && npm run build:server && npm start
// Environment (set on the host, never in the browser bundle):
//   PORT                                 port to listen on (default 3000)
//   SUPABASE_URL, SUPABASE_SECRET_KEY (sb_secret_…; or the older SUPABASE_SERVICE_ROLE_KEY)
//                                        storage, usage and sign-in checks (required when hosted)
//   DEEPSEEK_API_KEY [DEEPSEEK_MODEL]    the Study Guide
//   ELEVENLABS_API_KEY, FISH_API_KEY, FISH_VOICE_ID [FISH_TTS_MODEL]   voices
//   XAI_API_KEY                          painted pictures
//   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN   per-minute burst limits shared by every instance
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { apiHandler } from "./guide-api";
import { setRuntime } from "./runtime";
import { supabaseRuntime } from "./supabase-runtime";
import { makeCounter, setCounter } from "./redis";

// Keys from .env.local / .env in the project folder are loaded too (the dev server does this through Vite), so the
// same file works for `npm run dev` and `npm start`. Variables already set on the host always win.
for (const file of [".env.local", ".env"]) {
  const path = join(process.cwd(), file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || line.trimStart().startsWith("#")) continue;
    const value = m[2].replace(/^(["'])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined || process.env[m[1]] === "") process.env[m[1]] = value;
  }
}
const env = process.env as Record<string, string>;
const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
if (env.SUPABASE_URL && secret) setRuntime(supabaseRuntime(env.SUPABASE_URL, secret));
else console.warn("[server] SUPABASE_URL / SUPABASE_SECRET_KEY not set: files and counters are kept on this machine's disk");

// per-minute bursts in Redis (Upstash), shared by every server instance; without it, counted in memory
setCounter(makeCounter(env));
if (!env.UPSTASH_REDIS_REST_URL) console.warn("[server] UPSTASH_REDIS_REST_URL not set: burst limits are counted in this process only");

const ROOT = join(process.cwd(), "dist");
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8", ".gz": "application/gzip",
  ".webmanifest": "application/manifest+json",
};
// always revalidated, so a new build's page, service worker and manifest reach installed apps at once
const FRESH = new Set(["/sw.js", "/sw-push.js", "/manifest.webmanifest"]);
const SECURITY: Record<string, string> = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const path = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  const real = existsSync(file) && statSync(file).isFile() ? file : join(ROOT, "index.html"); // the app's own routes
  const ext = extname(real);
  for (const [k, v] of Object.entries(SECURITY)) res.setHeader(k, v);
  res.setHeader("Content-Type", TYPES[ext] ?? "application/octet-stream");
  res.setHeader("Cache-Control", ext === ".html" || FRESH.has(path) ? "no-cache" : path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=2592000");
  res.end(req.method === "HEAD" ? undefined : readFileSync(real));
}

const api = apiHandler(env);
createServer((req, res) => {
  if ((req.url ?? "").startsWith("/api/")) return api(req, res);
  if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; return res.end(); }
  serveStatic(req, res);
}).listen(Number(env.PORT ?? 3000), () => console.log(`[server] Bible Study on http://localhost:${env.PORT ?? 3000}`));
