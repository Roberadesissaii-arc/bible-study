// PWA upgrade / stale-file recovery test (audit F02), in a real browser with the service worker:
//   1. version A is served; the app opens and its service worker takes control
//   2. the server switches to version B (all hashed file names change; A's page files are now 404)
//   3. the open tab moves to a page whose file it hasn't loaded yet → it must recover (reload once and show the page),
//      never stay blank, and the service worker must not have cached any HTML under a script's name
// Usage: node scripts/pwa-upgrade-test.mjs <app url> <switch command…>
//   the switch command is run between steps 1 and 3 (e.g. a script that points the server's dist/ at version B)
// Uses headless Edge on --remote-debugging-port=9333 (README, Testing).
import { execSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const [app, ...sw] = process.argv.slice(2);
if (!app || !sw.length) { console.error("usage: node scripts/pwa-upgrade-test.mjs <app url> <command that switches the server to version B>"); process.exit(2); }
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.connect({ browserURL: process.env.BROWSER_URL || "http://127.0.0.1:9333" });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
try {
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(app + "/", { waitUntil: "networkidle0" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "networkidle0" });
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  check("version A: the service worker controls the page", controlled);
  const before = await page.evaluate(() => [...document.querySelectorAll("script[src]")].map((s) => s.src).join(" "));

  execSync(sw.join(" "), { stdio: "inherit" });
  await wait(500);

  // move inside the app to a page whose file version A never loaded (Study Studio is a lazy page)
  await page.evaluate(() => { history.pushState({}, "", "/studio"); window.dispatchEvent(new PopStateEvent("popstate")); });
  let ok = false, title = "", state = "";
  for (let i = 0; i < 40 && !ok; i++) {
    await wait(500);
    ({ title, state } = await page.evaluate(() => ({ title: document.title, state: document.querySelector(".error-page") ? "error-page" : document.title.startsWith("Study Studio") && (document.querySelector("main")?.innerText.trim().length ?? 0) > 20 ? "studio" : document.body.innerText.trim() ? "other" : "blank" })).catch(() => ({ title: "", state: "navigating" })));
    ok = state === "studio" || state === "error-page";
  }
  const after = await page.evaluate(() => [...document.querySelectorAll("script[src]")].map((s) => s.src).join(" "));
  check("after the switch the page is not blank", ok && state !== "blank", `${state} · "${title}"`);
  check("it recovered to the new version on its own (reloaded once)", state === "studio" && after !== before, state);
  const poisoned = await page.evaluate(async () => {
    const out = [];
    for (const name of await caches.keys()) {
      const c = await caches.open(name);
      for (const req of await c.keys()) {
        if (!/\/assets\/.*\.(m?js|css)$/.test(new URL(req.url).pathname)) continue;
        const res = await c.match(req);
        if ((res?.headers.get("content-type") ?? "").includes("text/html")) out.push(req.url);
      }
    }
    return out;
  });
  check("no HTML is cached under a script or style name", poisoned.length === 0, poisoned.slice(0, 3).join(", "));
  check("no uncaught page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
} finally { await ctx.close(); await browser.disconnect(); }
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} PWA upgrade checks passed`);
process.exit(failed ? 1 : 0);
