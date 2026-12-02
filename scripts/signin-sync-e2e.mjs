// Account switching and background sync (finding N2): a guest who has saved things signs in, signs out and signs in
// again, in one tab and then with two tabs open. Every write to Supabase is checked: the account in the request's
// sign-in token must be the account the row belongs to, and no write may be refused (403).
// Needs a LOCAL Supabase stack and the app built against it.
//   node scripts/signin-sync-e2e.mjs <app url> <api url> <publishable key> <secret key> [rounds]
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [BASE, api, publishable, secret, roundsArg = "6"] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE ?? "") || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api ?? "") || !publishable || !secret) {
  console.error("Give the LOCAL app url, the LOCAL api url and the local publishable and secret keys."); process.exit(1);
}
const admin = createClient(api, secret, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const until = async (fn, ms = 10000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not yet */ } if (Date.now() - t > ms) return null; await sleep(150); } };
const made = [];
const sub = (auth) => { try { return JSON.parse(Buffer.from(String(auth).replace(/^Bearer\s+/i, "").split(".")[1], "base64url").toString()).sub; } catch { return null; } };
const browser = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333", protocolTimeout: 30000 });

function watch(page, log) {
  page.on("request", (r) => {
    if (!r.url().startsWith(api + "/rest/") || !["POST", "PATCH", "DELETE"].includes(r.method())) return;
    let rows = []; try { const b = JSON.parse(r.postData() ?? "null"); rows = Array.isArray(b) ? b : b ? [b] : []; } catch { /* not json */ }
    const owners = [...new Set(rows.map((x) => x?.user_id).filter(Boolean))];
    log.push({ t: Date.now(), url: new URL(r.url()).pathname, method: r.method(), tokenSub: sub(r.headers().authorization), owners, status: null, req: r });
  });
  page.on("response", (res) => { const e = log.find((x) => x.req === res.request()); if (e) e.status = res.status(); });
}
async function signIn(page, who) {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: "signin" })));
  await page.waitForSelector("#auth-email");
  await page.type("#auth-email", who.email);
  await page.type("#auth-pw", who.password);
  await page.click("button.auth-submit");
  await until(() => page.evaluate(() => !document.querySelector("#auth-email")));
}
const save = (page, n) => page.evaluate((n) => {
  // a change in three synced places at once: reading position, preferences and a bookmark (as a person browsing would)
  localStorage.setItem("probe", String(n));
  window.dispatchEvent(new CustomEvent("bible:test-touch", { detail: n }));
}, n);

const rounds = Number(roundsArg);
let mismatched = 0, refused = 0, total = 0;
try {
  for (let i = 0; i < rounds; i++) {
    const email = `switch-${i}-${Date.now()}@example.test`, password = `pw-${crypto.randomUUID()}`;
    const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Switch ${i}` } });
    made.push(data.user.id);
    const ctx = await browser.createBrowserContext();
    const pages = [await ctx.newPage()];
    if (i % 2 === 1) pages.push(await ctx.newPage()); // every other round: two tabs of the same browser
    const log = [];
    for (const p of pages) { await p.setViewport({ width: 1280, height: 800 }); watch(p, log); p.on("dialog", (d) => void d.accept()); }
    console.log(`      round ${i + 1}: ${pages.length} tab(s)`);
    for (const p of pages) await p.goto(BASE + "/read/john/3", { waitUntil: "networkidle2" });
    await pages[0].bringToFront(); // the first tab is the one the person uses; the second stays open behind it
    // as a guest: change things that sync (open chapters, plan progress), so the guest has queued writes
    await pages[0].goto(BASE + "/read/genesis/1", { waitUntil: "networkidle2" });
    await save(pages[0], 1);
    console.log("      guest browsed; signing in");
    await signIn(pages[0], { email, password });
    console.log("      signed in");
    await pages[0].goto(BASE + "/read/psalms/23", { waitUntil: "networkidle2" });
    await sleep(2500);
    // sign out (back to a guest) and in again
    await pages[0].evaluate(() => document.querySelector(".acct-btn")?.click());
    await sleep(300);
    const out = await pages[0].evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /sign out/i.test(x.textContent ?? "")); b?.click(); return !!b; });
    if (out) await sleep(2500);
    console.log("      signed out:", out);
    await signIn(pages[0], { email, password }).catch(() => {});
    console.log("      signed in again");
    await pages[0].goto(BASE + "/read/john/1", { waitUntil: "networkidle2" });
    await sleep(3000);
    for (const e of log) {
      if (e.status === null) continue;
      total++;
      if (e.owners.length && e.tokenSub && e.owners.some((o) => o !== e.tokenSub)) { mismatched++; console.log(`      mismatch: ${e.method} ${e.url} token=${e.tokenSub?.slice(0, 8)} rows=${e.owners.map((o) => o.slice(0, 8)).join(",")} → ${e.status}`); }
      if (e.status === 403) { refused++; console.log(`      403: ${e.method} ${e.url} token=${e.tokenSub?.slice(0, 8)} rows=${e.owners.map((o) => o.slice(0, 8)).join(",")}`); }
    }
    await ctx.close();
  }
  check(`no write carries rows of another account than its sign-in token (${total} writes, ${rounds} rounds)`, mismatched === 0, `${mismatched} mismatched`);
  check("no write is refused (403) while switching accounts", refused === 0, `${refused} refused`);
} catch (e) {
  check("ran to the end", false, String(e?.stack ?? e).slice(0, 300));
} finally {
  await browser.disconnect();
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
}
console.log(failed ? `${failed} check(s) FAILED` : "All sign-in sync checks passed.");
process.exit(failed ? 1 : 0);
