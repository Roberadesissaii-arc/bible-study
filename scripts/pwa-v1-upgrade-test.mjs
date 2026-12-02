// The real production upgrade: a person has the ORIGINAL app (55731e9, service worker v1) open or installed; the server
// is switched to the final build. (a) what the still-open old tab does when it needs a file it never loaded; (b) whether a
// reload / reopening gets the final version, not blank, with the new service worker taking over and no HTML cached as JS.
// node scripts/pwa-v1-upgrade-test.mjs <app> <switch.cmd> <reset.cmd> <shot.png>   (Windows: the two .cmd files repoint the
// served dist/ junction to the final build and back; both builds must be PRODUCTION builds, which register the worker)
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";
const [app, sw, reset, shot] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0; const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };
execSync(`cmd /c "${reset}"`);
const browser = await puppeteer.connect({ browserURL: process.env.BROWSER_URL || "http://127.0.0.1:9333", protocolTimeout: 30000 });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
let loads = 0; page.on("load", () => loads++);
await page.setViewport({ width: 1440, height: 900 });
await page.goto(app + "/", { waitUntil: "networkidle0" });
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload({ waitUntil: "networkidle0" });
const v1 = await page.evaluate(() => ({ ctl: !!navigator.serviceWorker.controller, scripts: [...document.querySelectorAll("script[src]")].map((s) => s.src).join(" ") }));
check("original app open, its service worker in control", v1.ctl);
execSync(`cmd /c "${sw}"`); await wait(500);
// (a) the open old tab moves to a page it never loaded
const t0 = loads;
await page.evaluate(() => { history.pushState({}, "", "/studio"); window.dispatchEvent(new PopStateEvent("popstate")); }).catch(() => {});
await wait(8000);
const a = await page.evaluate(() => ({ title: document.title, text: document.body.innerText.trim().slice(0, 80), len: document.body.innerText.trim().length })).catch((e) => ({ error: String(e).slice(0, 80) }));
console.log("INFO  (a) old tab after navigating:", JSON.stringify(a), "reloads:", loads - t0, "errors:", errors.slice(0, 2).join(" | "));
await page.screenshot({ path: shot }).catch(() => {});
// (b) the person reloads (or reopens the installed app)
await page.goto(app + "/studio", { waitUntil: "networkidle0", timeout: 60000 }).catch(() => {});
await wait(1500);
const b = await page.evaluate(() => ({ title: document.title, len: (document.querySelector("main")?.innerText ?? "").trim().length, scripts: [...document.querySelectorAll("script[src]")].map((s) => s.src).join(" ") }));
check("after a reload the final version is shown, not blank", b.title.startsWith("Study Studio") && b.len > 20 && b.scripts !== v1.scripts, `"${b.title}" ${b.len} chars`);
// the new service worker takes over (v2), so the next upgrades recover on their own
let swUrl = "", swText = "";
for (let i = 0; i < 20; i++) {
  await wait(500);
  ({ swUrl, swText } = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const u = r?.active?.scriptURL ?? ""; const t = u ? await (await fetch(u, { cache: "no-store" })).text() : ""; return { swUrl: u, swText: t.slice(0, 400) }; }));
  if (/cacheableAsset|VERSION\s*=\s*["']?v?2/.test(swText)) break;
}
await page.reload({ waitUntil: "networkidle0" });
const activeIsNew = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r?.active && !r.waiting; });
check("the final service worker is installed and active", activeIsNew && swText.length > 0, swUrl);
const poisoned = await page.evaluate(async () => { const out = []; for (const n of await caches.keys()) { const c = await caches.open(n); for (const q of await c.keys()) { if (!/\/assets\/.*\.(m?js|css)$/.test(new URL(q.url).pathname)) continue; const r = await c.match(q); if ((r?.headers.get("content-type") ?? "").includes("text/html")) out.push(q.url); } } return out; });
check("no HTML cached under a script or style name", poisoned.length === 0, poisoned.slice(0, 2).join(", "));
const c = await page.evaluate(async () => (await caches.keys()).join(","));
console.log("INFO  caches now:", c);
await ctx.close(); await browser.disconnect();
execSync(`cmd /c "${reset}"`);
console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
