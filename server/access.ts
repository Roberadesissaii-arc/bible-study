// Private access (owner and invited people only), enforced by the server itself.
// Cloudflare Access sits in front of the public address and lets only the people its policy names through; it adds a
// signed token to every request it forwards (the Cf-Access-Jwt-Assertion header). This server accepts a request only
// with a valid token for this application, so the site can't be reached around Cloudflare: not through Render's own
// onrender.com address, not by connecting to Render's IP addresses, and not by asking for an API or media path directly.
//   ACCESS_TEAM_DOMAIN  https://<team>.cloudflareaccess.com   (the Zero Trust team's address; the token's issuer)
//   ACCESS_AUD          the Access application's audience tag (several, comma-separated, while switching apps)
// Both set: every request needs a token, except Render's health check (GET /api/ready here), which never goes through
// Cloudflare and reports only booleans, and the email logo (/email-logo.png; Cloudflare needs a Bypass for it too). Neither set: the site is open as before. Only one set: the server refuses
// everything rather than run open by mistake.
import { createPublicKey, verify, type KeyObject } from "node:crypto";
import type { IncomingMessage } from "node:http";

export type AccessConfig = { team: string; aud: string[] };
type Jwk = { kid?: string; kty?: string; alg?: string; n?: string; e?: string };
export type AccessResult = { ok: true; email: string | null } | { ok: false; reason: string };

/** null: private access is off (neither variable set). "invalid": misconfigured, so refuse everything. */
export function accessConfig(env: Record<string, string | undefined>): AccessConfig | null | "invalid" {
  const team = (env.ACCESS_TEAM_DOMAIN ?? "").trim().replace(/\/+$/, "");
  const aud = (env.ACCESS_AUD ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!team && !aud.length) return null;
  const real = /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team);
  const test = env.ACCESS_ALLOW_TEST_ISSUER === "1" && /^http:\/\/127\.0\.0\.1:\d+$/.test(team); // the smoke test's local issuer
  if (!aud.length || !(real || test)) return "invalid";
  return { team, aud };
}

/** The one public file: the logo in the account emails, which mail apps fetch without signing in (exact path only). */
export const EMAIL_LOGO = "/email-logo.png";
/** Paths answered without a token: the deploy health check (each branch passes its own path) and the email logo. */
export const accessExempt = (method: string | undefined, path: string, health = "/api/ready") => (method === "GET" || method === "HEAD") && (path === health || path === EMAIL_LOGO);

const b64 = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
const json = (s: string) => { try { return JSON.parse(b64(s).toString("utf8")) as Record<string, unknown>; } catch { return null; } };

export function makeAccessGate(cfg: AccessConfig, opts: { fetchKeys?: () => Promise<Jwk[]>; now?: () => number } = {}) {
  const now = opts.now ?? (() => Date.now());
  const fetchKeys = opts.fetchKeys ?? (async () => {
    const r = await fetch(`${cfg.team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`certs ${r.status}`);
    return ((await r.json()) as { keys?: Jwk[] }).keys ?? [];
  });
  let keys = new Map<string, KeyObject>(), loadedAt = 0, lastTry = 0;
  let loading: Promise<void> | null = null;
  const load = () => (loading ??= (async () => {
    lastTry = now();
    try {
      const next = new Map<string, KeyObject>();
      for (const k of await fetchKeys()) if (k.kid && k.kty === "RSA" && k.n && k.e) next.set(k.kid, createPublicKey({ key: { kty: "RSA", n: k.n, e: k.e }, format: "jwk" }));
      if (next.size) { keys = next; loadedAt = now(); }
    } finally { loading = null; }
  })());
  async function keyFor(kid: string) {
    if (!keys.size || now() - loadedAt > 3_600_000) await load().catch(() => {});
    if (!keys.has(kid) && now() - lastTry > 60_000) await load().catch(() => {}); // Cloudflare rotated its keys
    return keys.get(kid) ?? null;
  }

  return async function check(token: string | undefined): Promise<AccessResult> {
    if (!token) return { ok: false, reason: "no_token" };
    const parts = token.split(".");
    if (parts.length !== 3) return { ok: false, reason: "malformed" };
    const head = json(parts[0]), body = json(parts[1]);
    if (!head || !body) return { ok: false, reason: "malformed" };
    if (head.alg !== "RS256" || typeof head.kid !== "string") return { ok: false, reason: "alg" };
    const key = await keyFor(head.kid);
    if (!key) return { ok: false, reason: keys.size ? "unknown_key" : "keys_unavailable" };
    if (!verify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), key, b64(parts[2]))) return { ok: false, reason: "signature" };
    if (body.iss !== cfg.team) return { ok: false, reason: "issuer" };
    const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
    if (!aud.some((a) => typeof a === "string" && cfg.aud.includes(a))) return { ok: false, reason: "audience" };
    const t = now() / 1000;
    if (typeof body.exp !== "number" || body.exp <= t) return { ok: false, reason: "expired" };
    if (typeof body.nbf === "number" && body.nbf > t + 30) return { ok: false, reason: "not_yet" };
    return { ok: true, email: typeof body.email === "string" ? body.email : null };
  };
}

export const accessToken = (req: IncomingMessage) => {
  const h = req.headers["cf-access-jwt-assertion"];
  return Array.isArray(h) ? h[0] : h;
};

/** The page a visitor without access sees: says nothing about the site beyond its being private. */
export const PRIVATE_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Private</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f4f4;color:#1a1a1a;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}main{max-width:420px;padding:24px;text-align:center}h1{font-size:22px;margin:0 0 8px}p{margin:0;color:#555}</style></head><body><main><h1>This site is private</h1><p>Access is by invitation only.</p></main></body></html>`;
