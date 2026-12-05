// Regression test for the production server (dist-server/index.mjs + dist/), run after `npm run build && npm run
// build:server`:  npm run test:server
// It starts the real server in a throw-away folder (so no .env.local is read and no real key exists), with a MOCK
// DeepSeek endpoint on localhost, and checks the audit fixes: F01 malformed URLs, F08 traversal, F02 real 404s for
// files, F18 robots/sitemap, F23 oversized bodies (413), F22 validation before quota, F05 fail-closed budget, F17 416,
// F07 security headers, readiness. No paid provider is ever contacted.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
if (!existsSync(join(root, "dist", "index.html")) || !existsSync(join(root, "dist-server", "index.mjs"))) { console.error("build first: npm run build && npm run build:server"); process.exit(2); }
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// a mock DeepSeek: counts calls and streams one short answer with usage
let mockCalls = 0;
const mock = createServer((req, res) => {
  mockCalls++;
  req.resume();
  req.on("end", () => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "Hello from the mock." } }] })}\n\n`);
    res.write(`data: ${JSON.stringify({ choices: [{ delta: {} }], usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 } })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
});
await new Promise((ok) => mock.listen(0, "127.0.0.1", ok));
const MOCK = `http://127.0.0.1:${mock.address().port}/chat/completions`;

function folder() {
  const dir = mkdtempSync(join(tmpdir(), "bs-smoke-"));
  symlinkSync(join(root, "dist"), join(dir, "dist"), "junction");
  mkdirSync(join(dir, "dist-sibling"));
  writeFileSync(join(dir, "dist-sibling", "probe.txt"), "secret-sibling-file");
  mkdirSync(join(dir, ".data", "drama"), { recursive: true });
  writeFileSync(join(dir, ".data", "drama", "TST-1.mp3"), Buffer.alloc(1000, 7));
  return dir;
}
async function start(extraEnv, port) {
  const dir = folder();
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: String(port), DEEPSEEK_API_KEY: "test-key-not-real", DEEPSEEK_ENDPOINT: MOCK, ...extraEnv };
  const child = spawn(process.execPath, [join(root, "dist-server", "index.mjs")], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", (d) => (log += d)); child.stderr.on("data", (d) => (log += d));
  let exited = null; child.on("exit", (c) => (exited = c));
  for (let i = 0; i < 80; i++) { try { await get(port, "/api/health"); break; } catch { await sleep(100); } }
  return { dir, child, port, log: () => log, exited: () => exited };
}
function raw(port, path, { method = "GET", headers = {}, body } = {}) {
  return new Promise((ok, bad) => {
    const r = request({ host: "127.0.0.1", port, path, method, headers, timeout: 8000 }, (res) => {
      const chunks = []; res.on("data", (c) => chunks.push(c)); res.on("end", () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") }));
    });
    r.on("timeout", () => { r.destroy(new Error("timeout")); });
    r.on("error", bad);
    if (body !== undefined) r.end(body); else r.end();
  });
}
const get = (port, path, headers) => raw(port, path, { headers });
const origin = (port) => ({ Origin: `http://127.0.0.1:${port}`, Host: `127.0.0.1:${port}`, "Content-Type": "application/json" });

// F02: the service workers must parse (a syntax error leaves installed apps without updates or notifications)
for (const f of ["sw.js", "sw-push.js"]) {
  let parsed = true;
  try { execFileSync(process.execPath, ["--check", join(root, "dist", f)], { stdio: "pipe" }); } catch { parsed = false; }
  check(`F02 dist/${f} parses`, parsed);
}

// ── instance A: generous budget ──
// without Supabase the server runs as "this computer": owner privileges on paid routes only with DEV_OWNER=1 (F23)
const A = await start({ DEV_OWNER: "1", DEEPSEEK_DAILY_TOKENS: "1000000", DEEPSEEK_MONTHLY_TOKENS: "5000000" }, 4391);
try {
  const home = await get(A.port, "/");
  check("GET / serves the app", home.status === 200 && /text\/html/.test(home.headers["content-type"] ?? ""));
  check("CSP header present", /default-src 'self'/.test(home.headers["content-security-policy"] ?? ""));
  check("HSTS header present", /max-age=\d+/.test(home.headers["strict-transport-security"] ?? ""));
  check("nosniff and frame options", home.headers["x-content-type-options"] === "nosniff" && home.headers["x-frame-options"] === "SAMEORIGIN");

  // F01: malformed percent-encoding, repeatedly, then the server must still answer
  let all400 = true;
  for (const p of ["/%E0%A4%A", "/%", "/%zz", "/read/%E0%A4%A", "/assets/%C0"]) for (let i = 0; i < 10; i++) { const r = await get(A.port, p); if (r.status !== 400) all400 = false; }
  check("F01 50 malformed URLs answer 400", all400);
  const after = await get(A.port, "/");
  check("F01 server still serves after malformed URLs", after.status === 200 && A.exited() === null);
  check("F01 null byte answers 400", (await get(A.port, "/a%00b")).status === 400);

  // F08: traversal into a sibling folder named dist-…, encoded and not
  const t1 = await get(A.port, "/../dist-sibling/probe.txt");
  const t2 = await get(A.port, "/%2e%2e/dist-sibling/probe.txt");
  const t3 = await get(A.port, "/..%2fdist-sibling%2fprobe.txt");
  const t4 = await get(A.port, "/%2e%2e%5cdist-sibling%5cprobe.txt");
  const leaked = [t1, t2, t3, t4].some((r) => r.body.includes("secret-sibling-file"));
  check("F08 sibling dist-* folder is never served", !leaked && [t1, t2, t3, t4].every((r) => r.status === 403 || r.status === 404), [t1, t2, t3, t4].map((r) => r.status).join(","));
  check("F08 parent .data folder is never served", !(await get(A.port, "/%2e%2e/.data/drama/TST-1.mp3")).body.includes("\u0007"));

  // F02: missing files are real 404s; routes still get the app
  const js = await get(A.port, "/assets/missing-abc123.js"), css = await get(A.port, "/assets/missing.css"), png = await get(A.port, "/covers/NOPE.webp");
  check("F02 missing .js is 404 (not HTML)", js.status === 404 && !/text\/html/.test(js.headers["content-type"] ?? ""));
  check("F02 missing .css is 404", css.status === 404);
  check("F02 missing picture is 404", png.status === 404);
  check("F02 an app route still gets index.html", (await get(A.port, "/read/john/3")).status === 200);
  check("F18 an unknown route gets the app (which shows Not Found)", (await get(A.port, "/no-such-page")).status === 200);
  const asset = readdirSync(join(root, "dist", "assets")).find((f) => f.endsWith(".js") && existsSync(join(root, "dist", "assets", f + ".br")));
  const gz = await raw(A.port, `/assets/${asset}`, { headers: { "Accept-Encoding": "br, gzip" } });
  check("F15 hashed asset served compressed and immutable", gz.status === 200 && /br|gzip/.test(gz.headers["content-encoding"] ?? "") && /immutable/.test(gz.headers["cache-control"] ?? ""), gz.headers["content-encoding"]);

  // F18: robots and sitemap
  const robots = await get(A.port, "/robots.txt");
  check("F18 robots.txt is text and disallows /api/", robots.status === 200 && /text\/plain/.test(robots.headers["content-type"]) && robots.body.includes("Disallow: /api/"));
  check("F18 sitemap.xml is 404 without SITE_URL (never HTML)", (await get(A.port, "/sitemap.xml")).status === 404);
  check("POST to a page is 405", (await raw(A.port, "/", { method: "POST", body: "" })).status === 405);

  // F23: oversized bodies end quickly with 413 (declared and chunked)
  let t = Date.now();
  const big = await raw(A.port, "/api/guide", { method: "POST", headers: { ...origin(A.port), "Content-Length": String(1_000_000) }, body: "x".repeat(1_000_000) }).catch((e) => ({ status: String(e.message) }));
  check("F23 1 MB body answers 413", big.status === 413, `${big.status} in ${Date.now() - t} ms`);
  t = Date.now();
  const chunked = await raw(A.port, "/api/guide", { method: "POST", headers: { ...origin(A.port), "Transfer-Encoding": "chunked" }, body: "y".repeat(600_000) }).catch((e) => ({ status: String(e.message) }));
  check("F23 chunked oversized body answers 413", chunked.status === 413, `${chunked.status} in ${Date.now() - t} ms`);
  check("F23 server still serves after oversized bodies", (await get(A.port, "/")).status === 200);

  // F22: invalid requests never count against the quota and never reach the model
  const before = mockCalls;
  const bad = await raw(A.port, "/api/guide", { method: "POST", headers: origin(A.port), body: "not json" });
  const badRole = await raw(A.port, "/api/guide", { method: "POST", headers: origin(A.port), body: JSON.stringify({ messages: [{ role: "system", content: "x" }] }) });
  const usageFile = join(A.dir, ".data", "records");
  const counted = existsSync(usageFile) && readdirSync(usageFile).some((f) => f.startsWith("usage-owner-"));
  check("F22 malformed requests answer 400", bad.status === 400 && badRole.status === 400);
  check("F22 malformed requests use no quota and no model call", !counted && mockCalls === before);
  check("foreign origin is refused", (await raw(A.port, "/api/guide", { method: "POST", headers: { ...origin(A.port), Origin: "https://evil.example" }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) })).status === 403);

  // a valid request goes to the (mock) model once and streams back
  const ok = await raw(A.port, "/api/guide", { method: "POST", headers: origin(A.port), body: JSON.stringify({ messages: [{ role: "user", content: "Who was Ruth?" }], page: "/" }) });
  check("valid Guide request streams from the mock model", ok.status === 200 && ok.body.includes("Hello from the mock") && mockCalls === before + 1);
  const budgetFile = existsSync(usageFile) ? readdirSync(usageFile).find((f) => f.startsWith("budget-deepseek_day_")) : null;
  check("F05 the call was booked in the site-wide token budget", !!budgetFile);

  // F17: ranges
  const r1 = await raw(A.port, "/api/drama/TST-1.mp3", { headers: { Range: "bytes=10-19" } });
  const r2 = await raw(A.port, "/api/drama/TST-1.mp3", { headers: { Range: "bytes=5000-" } });
  const r3 = await raw(A.port, "/api/drama/TST-1.mp3", { headers: { Range: "bytes=500-100" } });
  const r4 = await raw(A.port, "/api/drama/TST-1.mp3", { headers: { Range: "bytes=-100" } });
  check("F17 valid range is 206 with 10 bytes", r1.status === 206 && r1.headers["content-range"] === "bytes 10-19/1000" && r1.headers["content-length"] === "10");
  check("F17 range past the end is 416", r2.status === 416 && r2.headers["content-range"] === "bytes */1000");
  check("F17 reversed range is 416", r3.status === 416);
  check("F17 suffix range works", r4.status === 206 && r4.headers["content-range"] === "bytes 900-999/1000");

  // readiness
  const ready = await get(A.port, "/api/ready");
  check("readiness is 503 without Supabase", ready.status === 503 && JSON.parse(ready.body).ready === false);
  check("health still answers", (await get(A.port, "/api/health")).status === 200);
  check("API responses carry security headers", !!(await get(A.port, "/api/health")).headers["content-security-policy"]);
  check("server process never exited", A.exited() === null);
} finally { A.child.kill(); }

// ── instance B: no DeepSeek budget set → fail closed (hosted-style zero budget) ──
const B = await start({ DEV_OWNER: "1", DEEPSEEK_DAILY_TOKENS: "0" }, 4392);
try {
  const before = mockCalls;
  const r = await raw(B.port, "/api/guide", { method: "POST", headers: origin(B.port), body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });
  check("F05 a zero budget refuses the call (503 budget) without contacting the model", r.status === 503 && JSON.parse(r.body).error === "budget" && mockCalls === before);
} finally { B.child.kill(); }

// ── instance B2: no Supabase and no DEV_OWNER → paid routes refused, the model never called (F23) ──
const B2 = await start({ DEEPSEEK_DAILY_TOKENS: "1000000" }, 4395);
try {
  const before = mockCalls;
  const r = await raw(B2.port, "/api/guide", { method: "POST", headers: origin(B2.port), body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });
  check("F23 without DEV_OWNER a request with no account is refused (403 dev_owner_off), no model call", r.status === 403 && JSON.parse(r.body).error === "dev_owner_off" && mockCalls === before, `${r.status}`);
} finally { B2.child.kill(); }

// ── instance C: private access on (a local stand-in for Cloudflare's key endpoint) ──
const { generateKeyPairSync, sign } = await import("node:crypto");
const kp = generateKeyPairSync("rsa", { modulusLength: 2048 }), other = generateKeyPairSync("rsa", { modulusLength: 2048 });
const certs = createServer((req, res) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ keys: [{ ...kp.publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256" }] })); });
await new Promise((ok) => certs.listen(0, "127.0.0.1", ok));
const TEAM = `http://127.0.0.1:${certs.address().port}`, AUD = "smoke-aud";
const b64u = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const jwt = (over = {}, key = kp.privateKey) => {
  const h = b64u({ alg: "RS256", kid: "k1" }), t = Math.floor(Date.now() / 1000);
  const b = b64u({ iss: TEAM, aud: [AUD], email: "owner@example.test", iat: t, nbf: t, exp: t + 600, ...over });
  return `${h}.${b}.${sign("RSA-SHA256", Buffer.from(`${h}.${b}`), key).toString("base64url")}`;
};
const C = await start({ ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ACCESS_ALLOW_TEST_ISSUER: "1" }, 4393);
try {
  const tok = (t) => ({ "Cf-Access-Jwt-Assertion": t });
  const home = await get(C.port, "/");
  check("private: the site without a token is 403, says only that it is private, and isn't cached", home.status === 403 && home.body.includes("This site is private") && !home.body.includes('id="root"') && home.headers["cache-control"] === "no-store");
  let closed = true;
  for (const p of ["/index.html", "/api/health", "/api/drama/TST-1.mp3", "/api/drama/TST-1.json", "/api/cinema/DAN-3/manifest.json", "/api/teaching/x.mp3", "/sw.js", "/sw-push.js", "/manifest.webmanifest", "/robots.txt", "/data/web/GEN.json", "/assets/x.js", "/no-such-page"]) {
    const r = await get(C.port, p); if (r.status !== 403) { closed = false; console.log(`   open: ${p} ${r.status}`); }
  }
  check("private: pages, API, media, service workers, manifest and data all refuse a request without a token", closed);
  const calls = mockCalls, post = await raw(C.port, "/api/guide", { method: "POST", headers: origin(C.port), body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });
  check("private: a POST to the API without a token is refused before the API sees it", post.status === 403 && mockCalls === calls);
  check("private: the deploy health check still answers without a token", (await get(C.port, "/api/ready")).status === 503);
  const logo = await raw(C.port, "/email-logo.png");
  const lookalikes = await Promise.all(["/email-logo.png/", "/email-logo.png.map", "/icons/icon-192.png"].map((p) => get(C.port, p)));
  check("private: the email logo (only) is served without a token", logo.status === 200 && /^image\/png/.test(logo.headers["content-type"] ?? "") && lookalikes.every((r) => r.status === 403));
  check("private: with a valid token the site and the API work", (await get(C.port, "/", tok(jwt()))).status === 200 && (await get(C.port, "/api/health", tok(jwt()))).status === 200);
  const media = await raw(C.port, "/api/drama/TST-1.mp3", { headers: { ...tok(jwt()), Range: "bytes=10-19" } });
  check("private: with a valid token media still seeks (206)", media.status === 206 && media.headers["content-range"] === "bytes 10-19/1000");
  let refused = true;
  for (const [name, t] of [["another key", jwt({}, other.privateKey)], ["another app", jwt({ aud: ["not-this-app"] })], ["another issuer", jwt({ iss: "https://x.cloudflareaccess.com" })], ["expired", jwt({ exp: Math.floor(Date.now() / 1000) - 5 })], ["garbage", "a.b.c"]]) {
    const r = await get(C.port, "/", tok(t)); if (r.status !== 403) { refused = false; console.log(`   accepted: ${name} ${r.status}`); }
  }
  check("private: a token signed by another key, for another app or issuer, expired or garbage is refused", refused);
  check("private: a token in a cookie alone isn't enough", (await get(C.port, "/", { Cookie: `CF_Authorization=${jwt()}` })).status === 403);
  check("private: refusals are logged without the token", /access_denied/.test(C.log()) && !C.log().includes(jwt().split(".")[0] + "."));
} finally { C.child.kill(); }
// ── instance D: half-configured private access refuses everything (never runs open by mistake) ──
const D = await start({ ACCESS_AUD: AUD }, 4394);
try {
  check("private: only one of the two settings → every request refused (503)", (await get(D.port, "/")).status === 503 && (await get(D.port, "/api/health", { "Cf-Access-Jwt-Assertion": jwt() })).status === 503);
} finally { D.child.kill(); }
certs.close();

mock.close();
await sleep(300);
// remove the link to dist/ FIRST (rmdir removes a junction itself, never what it points to), then the rest
for (const d of [A.dir, B.dir, C.dir, D.dir]) {
  const link = join(d, "dist");
  try { rmdirSync(link); } catch { try { unlinkSync(link); } catch { /* already gone */ } }
  if (existsSync(join(link, "index.html"))) { console.error(`left ${d} in place: its dist link could not be removed safely`); continue; }
  try { rmSync(d, { recursive: true, force: true }); } catch { /* cleanup may lag on Windows */ }
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} server checks passed`);
process.exit(failed ? 1 : 0);
