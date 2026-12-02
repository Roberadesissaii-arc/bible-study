// Test-only preload for scripts/process-safety-test.mjs (loaded with `node --import`; never used by the app).
// BOOM_HEADER=1: the first Content-Type set on any request whose URL contains "__boom" throws, as an unexpected bug in a
//                handler would (sync for static files, inside a promise for async API routes).
// BOOM_UNCAUGHT=1 / BOOM_REJECTION=1: one second after start, throw an exception / reject a promise that nobody handles.
import http from "node:http";

if (process.env.BOOM_HEADER === "1") {
  const real = http.ServerResponse.prototype.setHeader;
  http.ServerResponse.prototype.setHeader = function (name, value) {
    if (!this.__boomed && String(name).toLowerCase() === "content-type" && String(this.req?.url ?? "").includes("__boom")) { this.__boomed = true; throw new Error("simulated handler bug"); }
    return real.call(this, name, value);
  };
}
if (process.env.BOOM_UNCAUGHT === "1") setTimeout(() => { throw new Error("simulated uncaught exception"); }, 1000);
if (process.env.BOOM_REJECTION === "1") setTimeout(() => { Promise.reject(new Error("simulated unhandled rejection")); }, 1000);
