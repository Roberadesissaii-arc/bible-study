// The production server: serves the built site (dist/) and the /api routes from one Node process.
//   npm run build && npm run build:server && npm start
// Environment (set on the host, never in the browser bundle):
//   PORT                                 port to listen on (default 3000)
//   SUPABASE_URL, SUPABASE_SECRET_KEY (sb_secret_…; or the older SUPABASE_SERVICE_ROLE_KEY)
//                                        storage, usage and sign-in checks (required when hosted)
//   DEEPSEEK_API_KEY [DEEPSEEK_MODEL]    the Study Guide (also needs the budgets in server/budget.ts)
//   ELEVENLABS_LIVE_API_KEY, FISH_API_KEY, FISH_VOICE_ID [FISH_TTS_MODEL]   live voices (budgets in server/budget.ts)
//   XAI_API_KEY                          painted pictures
//   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN   per-minute burst limits shared by every instance
//   SITE_URL                             the public address (robots.txt and sitemap.xml)
//   ACCESS_TEAM_DOMAIN, ACCESS_AUD       private access through Cloudflare Access (server/access.ts)
//   VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT   notifications: the System check test and "New teaching"
//                                        when a scheduled teaching opens (server/teaching-announce.ts)
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { apiHandler } from "./guide-api";
import { setRuntime } from "./runtime";
import { supabaseRuntime } from "./supabase-runtime";
import { startTeachingAnnouncer } from "./teaching-announce";
import { makeCounter, setCounter } from "./redis";
import { securityHeaders } from "./http";
import { serveStatic } from "./static";
import { log } from "./log";
import { alert, enableAlerts } from "./alerts";
import { robotsTxt, sitemapXml } from "./seo";
import { accessConfig, accessExempt, accessToken, makeAccessGate, PRIVATE_PAGE } from "./access";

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
// alerts (fatal errors, budgets, announcements) reach the admins' devices and ALERT_WEBHOOK_URL only from here (F23)
if (env.SUPABASE_URL && secret) { setRuntime(supabaseRuntime(env.SUPABASE_URL, secret, env)); enableAlerts(env); }
else log("warn", "config", { message: "SUPABASE_URL / SUPABASE_SECRET_KEY not set: files and counters are kept on this machine's disk" });

// per-minute bursts in Redis (Upstash), shared by every server instance; without it, counted in memory
setCounter(makeCounter(env));
if (!env.UPSTASH_REDIS_REST_URL) log("warn", "config", { message: "UPSTASH_REDIS_REST_URL not set: burst limits are counted in this process only" });

// Expected failures inside a request are caught where they happen (the try/catch below and the API dispatcher) and
// answered with 500. An exception nobody caught leaves the process in an unknown state, so it is logged as fatal,
// the server stops taking connections, and the process exits with code 1 so the host (Render) starts a fresh one.
let stopping = false;
function fatal(event: string, e: unknown) {
  log("error", event, { fatal: true, error: String((e as Error)?.stack ?? e).slice(0, 2000) });
  if (stopping) return;
  stopping = true;
  void alert("fatal", { source: event }); // tried within the grace period below
  process.exitCode = 1; // even if the loop empties before the timer, the host sees a failure and restarts
  server.close();
  setTimeout(() => process.exit(1), Number(env.SHUTDOWN_GRACE_MS ?? 3000)).unref();
}
process.on("uncaughtException", (e) => fatal("uncaught_exception", e));
process.on("unhandledRejection", (e) => fatal("unhandled_rejection", e));
for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => {
  log("info", "shutdown", { signal: sig });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10_000).unref();
});

const ROOT = join(process.cwd(), "dist");
const api = apiHandler(env);

// private access: with it on, nothing is served without a valid Cloudflare Access token (server/access.ts)
const access = accessConfig(env);
const gate = access && access !== "invalid" ? makeAccessGate(access) : null;
if (access === "invalid") log("error", "config", { message: "ACCESS_TEAM_DOMAIN / ACCESS_AUD incomplete or invalid: every request is refused" });
else if (access) log("info", "config", { message: "private access on" });
function refuse(res: import("node:http").ServerResponse, status: number) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(securityHeaders(env))) res.setHeader(k, v);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(PRIVATE_PAGE);
}

const server = createServer((req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  if (!access || accessExempt(req.method, path)) return handle(req, res, path);
  if (!gate) return refuse(res, 503);
  gate(accessToken(req)).then((r) => {
    if (r.ok) return handle(req, res, path);
    log("warn", "access_denied", { reason: r.reason, path: path.slice(0, 120) });
    refuse(res, r.reason === "keys_unavailable" ? 503 : 403);
  }, (e) => { log("error", "access_check_failed", { error: String((e as Error)?.message ?? e).slice(0, 200) }); refuse(res, 503); });
});
function handle(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse, path: string) {
  try {
    if (path.startsWith("/api/")) {
      for (const [k, v] of Object.entries(securityHeaders(env))) res.setHeader(k, v);
      return api(req, res);
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; res.setHeader("Allow", "GET, HEAD"); return res.end(); }
    if (path === "/robots.txt" || path === "/sitemap.xml") {
      for (const [k, v] of Object.entries(securityHeaders(env))) res.setHeader(k, v);
      const xml = path === "/sitemap.xml", body = xml ? sitemapXml(env.SITE_URL) : robotsTxt(env.SITE_URL);
      if (body === null) { res.statusCode = 404; res.setHeader("Content-Type", "text/plain; charset=utf-8"); return res.end("Not found"); }
      res.setHeader("Content-Type", xml ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.end(req.method === "HEAD" ? undefined : body);
    }
    serveStatic(ROOT, req, res, env);
  } catch (e) {
    log("error", "request_failed", { path: (req.url ?? "").slice(0, 200), error: String((e as Error)?.message ?? e).slice(0, 300) });
    if (!res.headersSent) { res.statusCode = 500; res.setHeader("Content-Type", "text/plain; charset=utf-8"); }
    res.end("Server error");
  }
}
// a malformed request (bad request line, oversized headers) gets a plain 400 and is logged, never an exception
server.on("clientError", (e: NodeJS.ErrnoException, socket) => {
  log("warn", "client_error", { code: e.code ?? "unknown" });
  if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n"); else socket.destroy();
});
// the port cannot be opened (in use, no permission): nothing can be served, so stop with a clear reason
server.on("error", (e: NodeJS.ErrnoException) => {
  log("error", "listen_failed", { fatal: true, code: e.code ?? "unknown", port: Number(env.PORT ?? 3000) });
  process.exit(1);
});
server.listen(Number(env.PORT ?? 3000), () => {
  log("info", "listening", { port: Number(env.PORT ?? 3000) });
  // a notification to "New teachings" devices when a scheduled teaching opens (needs storage, so only when hosted)
  if (env.SUPABASE_URL && secret) startTeachingAnnouncer(env);
});
