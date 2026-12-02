// Process-safety test for the production server (dist-server/index.mjs), run after the builds:  npm run test:process
// Checks that expected failures are answered and logged while the server keeps serving, and that unrecoverable ones
// end the process with code 1 and a structured "fatal" log line, so the host restarts it:
//   1. a malformed HTTP request gets 400 and a client_error log; the server still answers
//   2. a handler that throws (static file) or rejects (async API route) gets 500 and a log line; the server still answers
//   3. an uncaught exception and 4. an unhandled rejection: fatal log, exit code 1
//   5. a port already in use: listen_failed log, exit code 1
// Faults are injected by scripts/process-safety-preload.mjs (node --import). No provider is contacted.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmdirSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { createServer, request } from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
if (!existsSync(join(root, "dist-server", "index.mjs"))) { console.error("build first: npm run build && npm run build:server"); process.exit(2); }
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const preload = pathToFileURL(join(root, "scripts", "process-safety-preload.mjs")).href;

function start(port, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bs-proc-"));
  symlinkSync(join(root, "dist"), join(dir, "dist"), "junction");
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: String(port), SHUTDOWN_GRACE_MS: "300", ...extra };
  const child = spawn(process.execPath, ["--import", preload, join(root, "dist-server", "index.mjs")], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", (d) => (log += d)); child.stderr.on("data", (d) => (log += d));
  let code = null; const done = new Promise((ok) => child.on("exit", (c) => { code = c; ok(c); }));
  return { child, dir, log: () => log, code: () => code, done, // remove the junction itself first (never recurse through it into dist/), after the process has exited
    stop: async () => { if (code === null) { child.kill(); await done; } const link = join(dir, "dist"); try { rmdirSync(link); } catch { unlinkSync(link); } rmSync(dir, { recursive: true, force: true }); } };
}
const lines = (log) => log.split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
function get(port, path) {
  return new Promise((ok, bad) => {
    const r = request({ host: "127.0.0.1", port, path, timeout: 5000 }, (res) => { res.resume(); res.on("end", () => ok(res.statusCode)); });
    r.on("timeout", () => r.destroy(new Error("timeout"))); r.on("error", bad); r.end();
  });
}
async function up(port) { for (let i = 0; i < 80; i++) { try { return await get(port, "/api/health"); } catch { await sleep(100); } } return null; }
function rawSend(port, text) {
  return new Promise((ok) => { let got = ""; const s = connect(port, "127.0.0.1", () => s.write(text)); s.on("data", (d) => (got += d)); s.on("close", () => ok(got)); s.on("error", () => ok(got)); setTimeout(() => s.destroy(), 3000); });
}
const exitWithin = (p, ms) => Promise.race([p.done, sleep(ms).then(() => "still running")]);

// 1 and 2: recoverable failures
const A = start(4481, { BOOM_HEADER: "1" });
try {
  check("server starts", (await up(4481)) === 200);
  const bad = await rawSend(4481, "THIS IS NOT HTTP\r\n\r\n");
  check("malformed request gets 400", bad.startsWith("HTTP/1.1 400"), bad.split("\r\n")[0]);
  const huge = await rawSend(4481, `GET / HTTP/1.1\r\nHost: x\r\nX-Big: ${"a".repeat(70000)}\r\n\r\n`);
  check("oversized headers get 4xx", /^HTTP\/1\.1 4\d\d/.test(huge), huge.split("\r\n")[0]);
  check("client_error logged", lines(A.log()).some((l) => l.event === "client_error" && l.level === "warn"));
  check("static handler bug answers 500", (await get(4481, "/__boom.txt")) === 500);
  check("API route bug answers 500", (await get(4481, "/api/health?__boom")) === 500);
  await sleep(200);
  const errs = lines(A.log()).filter((l) => l.event === "request_failed" || l.event === "route_failed");
  check("handler bugs logged (not swallowed): static request_failed + API route_failed", errs.some((l) => l.event === "request_failed") && errs.some((l) => l.event === "route_failed"), errs.map((l) => l.event).join(", "));
  check("no fatal on recoverable errors", !lines(A.log()).some((l) => l.fatal));
  check("server still serves afterwards", (await get(4481, "/api/health")) === 200 && A.code() === null);
  check("logs are JSON lines without the injected header values", lines(A.log()).length > 0 && !A.log().includes("aaaaaaaaaa"));
} finally { await A.stop(); }

// 3 and 4: unrecoverable failures end the process
for (const [flag, event] of [["BOOM_UNCAUGHT", "uncaught_exception"], ["BOOM_REJECTION", "unhandled_rejection"]]) {
  const P = start(4482, { [flag]: "1" });
  try {
    await up(4482);
    const code = await exitWithin(P, 6000);
    check(`${event}: process exits with code 1`, code === 1, String(code));
    check(`${event}: fatal log line`, lines(P.log()).some((l) => l.event === event && l.fatal === true && l.level === "error"));
  } finally { await P.stop(); }
}

// 5: port already in use
const blocker = createServer(() => {}); await new Promise((ok) => blocker.listen(4483, ok));
const Q = start(4483);
try {
  const code = await exitWithin(Q, 6000);
  check("port in use: exits with code 1", code === 1, String(code));
  check("port in use: listen_failed logged", lines(Q.log()).some((l) => l.event === "listen_failed" && l.code === "EADDRINUSE"));
} finally { await Q.stop(); blocker.close(); }

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
