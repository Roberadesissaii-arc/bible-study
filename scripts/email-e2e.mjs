// Sign-up confirmation, password reset and email links end to end, against a LOCAL Supabase stack whose Mailpit inbox
// catches every email. Synthetic addresses only (@example.test). About 6 minutes: it waits out the one-email-a-minute
// limit and a link's expiry. The stack needs, in supabase/config.toml (docs/ops/DEPLOY_RUNBOOK.md §6):
//   [auth] site_url = "<app>", additional_redirect_urls = ["<app>/"]
//   [auth.email] enable_confirmations = true, max_frequency = "60s", otp_expiry = 120
//   [auth.email.template.confirmation] / [auth.email.template.recovery] content_path = the files in supabase/templates
// The app is a production build against the stack (VITE_SUPABASE_URL/_PUBLISHABLE_KEY), served with `npm start` on <app>.
//   node scripts/email-e2e.mjs <app> <api> <mailpit> <publishable> <secret>
//   e.g. http://127.0.0.1:5179 http://127.0.0.1:54321 http://127.0.0.1:54324 <publishable> <secret>
// BROWSER_URL: connect to an Edge already running with its own profile instead of launching one.
import puppeteer from "puppeteer-core";
import { createClient } from "@supabase/supabase-js";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const [APP, API, MAIL, PUBLISHABLE, SECRET] = process.argv.slice(2);
if (!SECRET || ![APP, API, MAIL].every((u) => /^http:\/\/(127\.0\.0\.1|localhost):/.test(u))) { console.error("usage: email-e2e.mjs <app> <api> <mailpit> <publishable> <secret>  (all on this computer)"); process.exit(1); }
const EXPIRY = Number(process.env.EMAIL_OTP_EXPIRY || 120); // seconds, as otp_expiry in the stack's config
const SHOTS = resolve(".data", "email-e2e"); mkdirSync(SHOTS, { recursive: true });
const admin = createClient(API, SECRET, { auth: { persistSession: false } });
const anon = () => createClient(API, PUBLISHABLE, { auth: { persistSession: false, flowType: "pkce" } });

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const note = (s) => console.log(`NOTE  ${s}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = Date.now().toString(36);
const addr = (k) => `${k}-${run}@example.test`;

const inbox = async (to) => { const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`); return (await r.json()).messages ?? []; };
async function waitMail(to, n = 1, ms = 15000) { const t = Date.now(); for (;;) { const m = await inbox(to); if (m.length >= n || Date.now() - t > ms) return m; await sleep(500); } }
const body = async (id) => (await fetch(`${MAIL}/api/v1/message/${id}`)).json();
const linkIn = (m) => (m.HTML || m.Text || "").replace(/&amp;/g, "&").match(/href="([^"]+)"/)?.[1] ?? null;
const newest = async (to, n) => { const m = await waitMail(to, n); return m.length >= n ? body(m[0].ID) : null; }; // Mailpit lists newest first
const userBy = async (email) => { const { data } = await admin.auth.admin.listUsers({ perPage: 1000 }); return data.users.find((u) => u.email === email) ?? null; };

const EDGE = process.env.BROWSER_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const shared = !!process.env.BROWSER_URL;
const browser = shared ? await puppeteer.connect({ browserURL: process.env.BROWSER_URL }) : await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--no-sandbox"] });
const errors = [];
async function open(label, width = 1440) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  page.setDefaultTimeout(20000); await page.setViewport({ width, height: 900 });
  page.on("pageerror", (e) => errors.push(`${label}: ${e}`));
  page.on("console", (m) => { if (m.type() === "error" && !/status of (400|401|403|404|422|429)/.test(m.text())) errors.push(`${label}: ${m.text()}`); });
  return { ctx, page };
}
const session = (page) => page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x)); if (!k) return null; const s = JSON.parse(localStorage.getItem(k)); return s?.user ? { email: s.user.email || null, anon: !!s.user.is_anonymous } : null; });
async function waitSession(page, pred, ms = 10000) { const t = Date.now(); for (;;) { const s = await session(page); if (pred(s) || Date.now() - t > ms) return s; await sleep(300); } }
const dialogText = (page) => page.evaluate(() => document.querySelector(".auth-main")?.innerText ?? "");
const waitDialog = (page, re, ms = 8000) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector(".auth-main")?.innerText ?? ""), { timeout: ms }, re.source).then(() => true, () => false);
async function openDialog(page, detail = "menu") { await page.evaluate((d) => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: d })), detail); await page.waitForSelector("#auth-form, .auth-sent"); }
async function fill(page, sel, v) { await page.click(sel); await page.keyboard.down("Control"); await page.keyboard.press("a"); await page.keyboard.up("Control"); await page.keyboard.press("Backspace"); await page.type(sel, v); }
async function signUpUI(page, email, pw) {
  await openDialog(page, "menu");
  await fill(page, "#auth-first", "Test"); await fill(page, "#auth-last", "Person");
  await fill(page, "#auth-email", email); await fill(page, "#auth-pw", pw); await fill(page, "#auth-pw2", pw);
  await page.click("#auth-form button[type=submit]");
  await page.waitForFunction(() => document.querySelector(".auth-sent") || document.querySelector(".auth-error"), { timeout: 15000 });
}
async function forgotUI(page, email) {
  await openDialog(page, "signin");
  await page.evaluate(() => [...document.querySelectorAll(".auth-link")].find((b) => /Forgot/.test(b.textContent))?.click());
  await page.waitForFunction(() => /Forgot your/.test(document.querySelector(".auth-h")?.textContent ?? ""));
  await fill(page, "#auth-email", email);
  await page.click("#auth-form button[type=submit]");
  await page.waitForFunction(() => document.querySelector(".auth-sent") || document.querySelector(".auth-error"), { timeout: 15000 });
}
async function follow(page, link) { await page.goto(link, { waitUntil: "networkidle0" }); await sleep(2500); return page.url(); }
const tidy = (page) => !/token_hash|[?&#](code|error_code|access_token)=/.test(page.url());
const fresh = async (label, width) => { const b = await open(label, width); await b.page.goto(APP + "/", { waitUntil: "networkidle0" }); await waitSession(b.page, (s) => !!s); return b; };

// ───────── 1. a guest signs up; the confirmation link, same browser ─────────
const A = await open("A");
await A.page.goto(APP + "/read/JHN/3", { waitUntil: "networkidle0" });
const g = await waitSession(A.page, (s) => !!s);
check("guest: a visitor gets an anonymous guest session automatically", !!g && g.anon);
const u1 = addr("confirm"), pw1 = "Correct-horse-1";
await signUpUI(A.page, u1, pw1);
check("sign-up: the dialog says to check the email", (await dialogText(A.page)).includes(`We sent a link to ${u1}`));
check("sign-up: 'Send it again' waits out the first minute (disabled, with a countdown)", await A.page.evaluate(() => { const b = [...document.querySelectorAll(".auth-again button")][0]; return !!b && b.disabled && /in \d+ s/.test(b.textContent); }));
const m1 = await newest(u1, 1);
check("sign-up: exactly one confirmation email arrives", (await inbox(u1)).length === 1);
note(`confirmation email: subject "${m1?.Subject}"`);
const link1 = m1 && linkIn(m1);
check("confirmation link: the app's own address with a one-time token, type email", !!link1 && link1.startsWith(APP + "/?token_hash=") && /type=email/.test(link1), link1?.replace(/token_hash=[^&]+/, "token_hash=…"));
{ const c = anon(); const { error } = await c.auth.signInWithPassword({ email: u1, password: pw1 }); check("before confirming: signing in is refused", !!error && /not confirmed/i.test(error.message), error?.message); }
check("before the link: the account is unconfirmed", !(await userBy(u1))?.email_confirmed_at);
await A.page.evaluate(() => document.querySelector(".auth-sent .auth-submit")?.click());
await follow(A.page, link1);
const s1 = await waitSession(A.page, (s) => s?.email === u1);
check("confirmation link, same browser: signed in as the new account", s1?.email === u1 && !s1.anon);
check("…the address bar no longer holds the token", tidy(A.page), A.page.url().replace(APP, ""));
check("…the account is confirmed", !!(await userBy(u1))?.email_confirmed_at);
// the same link again, elsewhere
{
  const B = await fresh("B");
  await follow(B.page, link1);
  const sB = await session(B.page);
  check("reused confirmation link: signs nobody in", !sB || sB.anon);
  check("reused confirmation link: the app explains the link expired or was used", await waitDialog(B.page, /expired or was already used/));
  check("…and tidies the address bar", tidy(B.page), B.page.url().replace(APP, ""));
  await B.ctx.close();
}

// ───────── 2. the confirmation link opened in another browser (a phone's mail app) ─────────
const u2 = addr("cross"), pw2 = "Correct-horse-2";
{
  const C = await fresh("C"); await signUpUI(C.page, u2, pw2);
  const link2 = linkIn(await newest(u2, 1));
  const D = await fresh("D");
  await follow(D.page, link2);
  const sD = await waitSession(D.page, (s) => s?.email === u2, 6000);
  check("confirmation link in ANOTHER browser: confirms and signs in there", sD?.email === u2 && !sD.anon && !!(await userBy(u2))?.email_confirmed_at, JSON.stringify(sD));
  await C.ctx.close(); await D.ctx.close();
}

// ───────── 3. unconfirmed sign-in offers a new confirmation email; Send it again ─────────
const u3 = addr("unconfirmed"), pw3 = "Correct-horse-3";
const F = await fresh("F"); await signUpUI(F.page, u3, pw3);
const firstLink3 = linkIn(await newest(u3, 1));
const firstMailAt = Date.now();
await F.page.evaluate(() => document.querySelector(".auth-sent .auth-submit")?.click());
await openDialog(F.page, "signin"); await fill(F.page, "#auth-email", u3); await fill(F.page, "#auth-pw", pw3);
await F.page.click("#auth-form button[type=submit]"); await F.page.waitForSelector(".auth-error", { timeout: 15000 }).catch(() => {}); await sleep(500);
check("unconfirmed sign-in: refused, with 'Send the confirmation email again'", /confirm your email first/i.test(await dialogText(F.page)) && !!(await F.page.$(".auth-resend")), (await dialogText(F.page)).replace(/\s+/g, " ").slice(0, 300) + " || " + JSON.stringify(await F.page.evaluate(() => ({ e: document.querySelector("#auth-email")?.value, p: document.querySelector("#auth-pw")?.value?.length, valid: document.querySelector("#auth-form")?.checkValidity() }))));
await F.page.click(".auth-resend"); await sleep(1500);
check("…inside the first minute it explains it must wait (no second email)", /less than a minute ago/i.test(await dialogText(F.page)) && (await inbox(u3)).length === 1, (await dialogText(F.page)).split("\n").find((l) => /minute|wait|Too many/i.test(l)));

// ───────── 4. password reset ─────────
const P = await fresh("P");
await sleep(Math.max(0, 61_000 - (Date.now() - firstMailAt)));
await F.page.click(".auth-resend"); await sleep(2000);
check("…after the minute 'Send the confirmation email again' sends a new one", (await inbox(u3)).length === 2 && (await dialogText(F.page)).includes(`We sent a link to ${u3}`));
const link3 = linkIn(await newest(u3, 2));
check("the newest confirmation link differs from the first", !!link3 && link3 !== firstLink3);
await forgotUI(P.page, u1);
check("reset: the dialog says a link was sent", (await dialogText(P.page)).includes(`We sent a link to ${u1}`));
const rm = await newest(u1, 2); const rlink = rm && linkIn(rm);
note(`reset email: subject "${rm?.Subject}"`);
check("reset link: the app's own address with a one-time token, type recovery", !!rlink && rlink.startsWith(APP + "/?token_hash=") && /type=recovery/.test(rlink));
{ const c = anon(); const r = await c.auth.resetPasswordForEmail(u1, { redirectTo: APP + "/" }); check("a second reset from elsewhere within a minute is refused (429)", r.error?.status === 429, `${r.error?.status} ${r.error?.message}`); }
await P.page.evaluate(() => document.querySelector(".auth-sent .auth-submit")?.click());
await follow(P.page, rlink);
const recoverShown = await waitDialog(P.page, /Choose a new password/);
check("reset link, same browser, AFTER a refused second request: still asks for a new password", recoverShown, recoverShown ? "" : (await dialogText(P.page)).slice(0, 80));
check("…the address bar no longer holds the token", tidy(P.page));
const newPw = "Correct-horse-NEW";
if (recoverShown) { await fill(P.page, "#auth-pw", newPw); await fill(P.page, "#auth-pw2", newPw); await P.page.click("#auth-form button[type=submit]"); await sleep(2500); }
{ const c = anon(); const ok = await c.auth.signInWithPassword({ email: u1, password: newPw }); check("after the reset: the new password signs in", !ok.error, ok.error?.message); }
{ const c = anon(); const old = await c.auth.signInWithPassword({ email: u1, password: pw1 }); check("after the reset: the old password is refused", !!old.error, old.error?.message ?? "accepted"); }
{ const Q = await fresh("Q"); await follow(Q.page, rlink); check("the used reset link, again: signs nobody in and explains", (!(await session(Q.page)) || (await session(Q.page)).anon) && await waitDialog(Q.page, /expired or was already used/)); await Q.ctx.close(); }
await P.ctx.close();
// reset opened in another browser
{
  await sleep(61_000);
  const R1 = await fresh("R1"); await forgotUI(R1.page, u2);
  const r2 = linkIn(await newest(u2, 2));
  const R2 = await fresh("R2"); await follow(R2.page, r2);
  check("reset link in ANOTHER browser: asks for a new password there", await waitDialog(R2.page, /Choose a new password/));
  await R1.ctx.close(); await R2.ctx.close();
}

// ───────── 5. invalid, foreign and old-style links ─────────
{
  const E = await fresh("E");
  await follow(E.page, `${APP}/?token_hash=${"0".repeat(56)}&type=email`);
  check("made-up token: signs nobody in and explains", (!(await session(E.page)) || (await session(E.page)).anon) && await waitDialog(E.page, /expired or was already used/));
  await follow(E.page, `${APP}/?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired#error=access_denied&error_code=otp_expired`);
  check("Supabase's own error redirect (otp_expired): explained and tidied", await waitDialog(E.page, /expired or was already used/) && tidy(E.page), E.page.url().replace(APP, ""));
  await follow(E.page, `${APP}/?code=00000000-0000-0000-0000-000000000000`);
  check("an older-style code link that can't be finished here: asks the person to sign in", await waitDialog(E.page, /Almost there/) && tidy(E.page), E.page.url().replace(APP, ""));
  await E.ctx.close();
}
{
  const ghost = addr("nobody"); const c = anon(); const r = await c.auth.resetPasswordForEmail(ghost, { redirectTo: APP + "/" }); await sleep(3000);
  check("reset for an unknown address: same answer as a real one, and no email", !r.error && (await inbox(ghost)).length === 0, r.error?.message);
}
{
  await sleep(61_000);
  const c = anon(); await c.auth.resetPasswordForEmail(u2, { redirectTo: "https://evil.example/steal" });
  const l = linkIn(await newest(u2, 3));
  check("a foreign redirectTo is ignored: the email still links to the app's own address", !!l && l.startsWith(APP + "/"), l?.replace(/token_hash=[^&]+/, "token_hash=…"));
}

// ───────── 6. the expired link (after otp_expiry) ─────────
{
  const wait = firstMailAt + 61_000 + (EXPIRY + 5) * 1000 - Date.now(); if (wait > 0) await sleep(wait);
  const G = await fresh("G");
  await follow(G.page, link3);
  check("expired confirmation link: account stays unconfirmed, nobody signed in", !(await userBy(u3))?.email_confirmed_at && (!(await session(G.page)) || (await session(G.page)).anon));
  check("expired confirmation link: the app explains and offers a way on", await waitDialog(G.page, /expired or was already used/));
  await G.ctx.close(); await F.ctx.close();
}

// ───────── 7. guests and phones ─────────
{
  const H = await open("H", 390); await H.page.goto(APP + "/read/JHN/3", { waitUntil: "networkidle0" });
  const s = await waitSession(H.page, (x) => !!x);
  check("a new visitor at 390 px is a guest and reads John 3", !!s && s.anon && (await H.page.$$eval("[data-v]", (v) => v.length)) > 20);
  await signUpUI(H.page, addr("phone"), "Correct-horse-4");
  const over = await H.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("390 px: 'Check your email' with 'Send it again' fits", /Send it again/.test(await dialogText(H.page)) && over <= 0, `${over}px`);
  await H.page.screenshot({ path: resolve(SHOTS, "sent-390.png") });
  await follow(H.page, `${APP}/?token_hash=${"1".repeat(56)}&type=recovery`);
  const over2 = await H.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("390 px: the expired-link notice fits", await waitDialog(H.page, /expired or was already used/) && over2 <= 0, `${over2}px`);
  await H.page.screenshot({ path: resolve(SHOTS, "expired-390.png") });
  await H.ctx.close();
}
{ const W = await fresh("W"); await follow(W.page, `${APP}/?token_hash=${"2".repeat(56)}&type=email`); await waitDialog(W.page, /expired/); await W.page.screenshot({ path: resolve(SHOTS, "expired-1440.png") }); await W.ctx.close(); }
await A.ctx.close();
check("no page errors or unexpected console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
if (shared) await browser.disconnect(); else await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
