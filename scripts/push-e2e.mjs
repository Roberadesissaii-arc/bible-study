// Phone notifications end to end, against a LOCAL Supabase stack: a production build (with the service worker) in Edge
// turns notifications on in Profile, the send command (scripts/push.mts) sends a real web push through the browser's
// push service, and the service worker shows it. Then topics and turning off.
//   1. local stack with supabase/pending/20261204000000_push_notifications.sql applied
//   2. build with VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY pointing at it, serve with npm start on <app>
//   3. node scripts/push-e2e.mjs <app> <api> <publishable> <secret>
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
const [app, api, , secret] = process.argv.slice(2); // the publishable key is built into the app
if (!app || !api || !/127\.0\.0\.1|localhost/.test(api)) { console.error("usage: push-e2e.mjs http://localhost:5177 http://127.0.0.1:54321 <publishable> <secret>"); process.exit(1); }
const EDGE = process.env.BROWSER_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) pass++; else fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (args) => execFileSync(process.execPath, ["--import", "tsx/esm", "scripts/push.mts", ...args], {
  encoding: "utf8", env: { ...process.env, SUPABASE_URL: api, SUPABASE_SECRET_KEY: secret, TSX_TSCONFIG_PATH: "tsconfig.app.json" } }).trim();
const admin = createClient(api, secret, { auth: { persistSession: false } });
const rows = async () => (await admin.from("push_subscriptions").select("endpoint, topics")).data ?? [];

// start from a clean table on the local stack (fake addresses left by push-test.mjs would be counted)
await admin.from("push_subscriptions").delete().neq("endpoint", "");
const before = (await rows()).length;
// BROWSER_URL: use an Edge that is already running with a profile of its own (e.g. --remote-debugging-port=9444), for
// when puppeteer cannot launch Edge itself (a pending Edge update makes the launch exit at once); otherwise launch one
const shared = !!process.env.BROWSER_URL;
const browser = shared ? await puppeteer.connect({ browserURL: process.env.BROWSER_URL }) : await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--no-sandbox"] });
const ctx = browser.defaultBrowserContext(); // push needs a normal (not incognito) context: give BROWSER_URL a browser of its own
await ctx.overridePermissions(app, ["notifications"]);
const page = await ctx.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${app}/me`, { waitUntil: "networkidle0" });
// the service worker takes control after the first load
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload({ waitUntil: "networkidle0" });
await wait(1500);
const sw = () => page.$('input[aria-label="Notifications"]');
ok("Profile shows the Notifications switch", !!(await sw()));
ok("it starts off and is enabled", await page.$eval('input[aria-label="Notifications"]', (i) => !i.checked && !i.disabled).catch(() => false));
// the floating bottom menu bar covers the end of the page on a 390 × 844 phone: scroll the switch up first, as a person would
await (await sw()).evaluate((e) => e.scrollIntoView({ block: "center" }));
await wait(300);
await (await sw()).click();
let on = false;
for (let i = 0; i < 40 && !on; i++) { await wait(500); on = await page.$eval('input[aria-label="Notifications"]', (i) => i.checked).catch(() => false); }
const pushErr = on ? "" : await page.evaluate(() => document.querySelector(".rs-note")?.textContent ?? "");
ok("turning it on subscribes this device", on, pushErr);
const mine = (await rows()).slice(before);
ok("the device's push address is stored", (await rows()).length === before + 1, `${(await rows()).length - before} new row(s)`);
ok("all three topics are on at first", mine[0]?.topics?.length === 3);
ok("the three topic switches show", (await page.$$('input[aria-label="New teachings"], input[aria-label="New podcasts"], input[aria-label="App updates"]')).length === 3);

let out = send(["--topic", "teachings", "--title", "New teaching: Test", "--body", "A test from push-e2e", "--url", "/plans?view=teachings"]);
ok("the send command reaches the device", /sent 1\b/.test(out), out);
let shown = [];
for (let i = 0; i < 30 && !shown.length; i++) { await wait(500); shown = await page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ title: n.title, body: n.body, url: n.data?.url }))); }
ok("the service worker shows the notification", shown.some((n) => n.title === "New teaching: Test" && n.body === "A test from push-e2e"), JSON.stringify(shown));
ok("it carries the page to open", shown.some((n) => n.url === "/plans?view=teachings"));

await page.evaluate(async () => { for (const n of await (await navigator.serviceWorker.ready).getNotifications()) n.close(); });
await page.click('input[aria-label="New podcasts"]');
await wait(1500);
const t2 = (await rows()).find((r) => r.endpoint === mine[0]?.endpoint)?.topics ?? [];
ok("turning a topic off is saved", !t2.includes("podcasts") && t2.includes("teachings"), t2.join(","));
out = send(["--topic", "podcasts", "--title", "New podcast", "--body", "should not arrive"]);
ok("a topic that is off isn't sent", /0 device/.test(out), out);

await page.click('input[aria-label="Notifications"]');
let off = false;
for (let i = 0; i < 20 && !off; i++) { await wait(500); off = await page.$eval('input[aria-label="Notifications"]', (i) => !i.checked).catch(() => false); }
ok("turning it off removes the device", off && (await rows()).length === before);
ok("the browser's subscription is gone too", await page.evaluate(async () => !(await (await navigator.serviceWorker.ready).pushManager.getSubscription())));
ok("no page errors", errors.length === 0, errors.join(" | "));
if (shared) { await page.close(); await browser.disconnect(); } else await browser.close();
console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
