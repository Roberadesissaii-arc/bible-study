// Study together: removing a member while EVERYONE is connected, in three real browsers (audit F09).
// Ann (owner), Ben and Cara open the same shared study. Ann removes Ben from the members panel while all three tabs
// stay open. Expected: the study's live key rotates, Ann's and Cara's apps move to the new private channel and keep
// collaborating, and Ben's still-open browser receives no further live traffic (cursors, presence, saves) for it.
// The test watches Ben's actual WebSocket frames (CDP), not just his screen.
// Needs a LOCAL Supabase stack with this project's migrations and the app built against it, served on <app>.
//   node scripts/revocation-e2e.mjs <app url> <api url> <publishable key> <secret key>
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [BASE, api, publishable, secret] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE ?? "") || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api ?? "") || !publishable || !secret) {
  console.error("Give the LOCAL app url, the LOCAL api url and the local publishable and secret keys."); process.exit(1);
}
const admin = createClient(api, secret, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const until = async (fn, ms = 10000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not yet */ } if (Date.now() - t > ms) return null; await sleep(150); } };
const made = [];
async function account(first) {
  const email = `${first.toLowerCase()}-rev-${Date.now()}@example.test`, password = `pw-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: first, first_name: first } });
  if (error) throw error;
  made.push(data.user.id);
  return { email, password, id: data.user.id, first };
}
const browser = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333" });
const ctxs = [];
async function open(who) {
  const ctx = await browser.createBrowserContext(); ctxs.push(ctx);
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [], frames = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|WebSocket is closed|status of 503|status of 403/.test(m.text())) errors.push(m.text()); });
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  cdp.on("Network.webSocketFrameReceived", (e) => frames.push({ t: Date.now(), data: String(e.response?.payloadData ?? "") }));
  await page.goto(BASE + "/", { waitUntil: "networkidle2" });
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: "signin" })));
  await page.waitForSelector("#auth-email");
  await page.type("#auth-email", who.email);
  await page.type("#auth-pw", who.password);
  await page.click("button.auth-submit");
  await until(() => page.evaluate(() => !document.querySelector("#auth-email")));
  return { ...who, ctx, page, errors, frames };
}
const studio = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bible-study.v1.studio") || "null"));
const activeOf = async (page) => { const s = await studio(page); return s?.studies.find((x) => x.id === s.activeId) ?? null; };
const clickText = (page, sel, text) => page.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(text)); if (!el) return false; el.click(); return true; }, sel, text);
const moveCursor = async (page, dx) => {
  const box = await page.$eval(".canvas", (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  for (let i = 0; i < 6; i++) { await page.mouse.move(box.x + box.w * 0.4 + dx + i * 7, box.y + box.h * 0.45); await sleep(90); }
};
/** live frames about this study's private channel(s): broadcasts (cursors, drags) and presence */
const liveFrames = (frames, sid, from) => frames.filter((f) => f.t >= from && f.data.includes(`study-live:${sid}`) && /"(broadcast|presence_diff|presence_state)"/.test(f.data));
const saveFrames = (frames, sid, from) => frames.filter((f) => f.t >= from && f.data.includes("postgres_changes") && f.data.includes(sid));

try {
  const ann = await account("Ann"), ben = await account("Ben"), cara = await account("Cara");
  const A = await open(ann), B = await open(ben), C = await open(cara);
  await A.page.goto(BASE + "/studio", { waitUntil: "networkidle2" });
  await A.page.waitForSelector(".start-card2");
  await clickText(A.page, "button.start-card2", "Hebrews 11");
  await A.page.waitForSelector(".cc-passage");
  await A.page.click(".st-team-btn");
  await A.page.waitForSelector(".st-share");
  await A.page.click(".st-share");
  const link = await until(() => A.page.evaluate(() => { const t = document.querySelector(".st-url")?.textContent ?? ""; return /join=/.test(t) ? t : null; }), 10000);
  await A.page.click(".st-team-btn");
  const shared = await activeOf(A.page);
  check("setup: Ann shares a study", !!link && shared?.shared?.role === "owner");
  for (const P of [B, C]) await P.page.goto(`http://${link}`, { waitUntil: "networkidle2" });
  const bJoined = await until(async () => (await activeOf(B.page))?.id === shared.id);
  const cJoined = await until(async () => (await activeOf(C.page))?.id === shared.id);
  check("setup: Ben and Cara join; all three are on the same study", !!bJoined && !!cJoined);
  const key1 = (await admin.from("shared_studies").select("live_key").eq("id", shared.id).single()).data.live_key;
  await sleep(2000);

  // before: live collaboration reaches everyone
  await moveCursor(A.page, 0);
  const bSaw = await until(() => B.page.evaluate(() => document.querySelector(".cv-cursor em")?.textContent));
  const cSaw = await until(() => C.page.evaluate(() => document.querySelector(".cv-cursor em")?.textContent));
  check("before removal: Ann's cursor reaches Ben and Cara", bSaw === "Ann" && cSaw === "Ann", `${bSaw}/${cSaw}`);
  check("before removal: Ben's browser is on the private channel with the study's key", B.frames.some((f) => f.data.includes(`study-live:${shared.id}:${key1}`)));

  // Ann removes Ben while all three tabs are open
  await A.page.click(".st-team-btn");
  await A.page.waitForSelector(".st-members");
  await A.page.hover(".st-members .can-remove");
  const removedAt = Date.now();
  const clicked = await A.page.evaluate(() => { const b = [...document.querySelectorAll(".st-remove")].find((x) => /Ben/.test(x.getAttribute("aria-label") ?? "")); b?.click(); return !!b; });
  check("Ann removes Ben from the members panel", clicked);
  const key2 = await until(async () => { const k = (await admin.from("shared_studies").select("live_key").eq("id", shared.id).single()).data.live_key; return k !== key1 ? k : null; });
  check("the study's live key rotates", !!key2);
  // the remaining members' apps move to the new channel
  const aMoved = await until(() => A.frames.some((f) => f.data.includes(`study-live:${shared.id}:${key2}`) && f.data.includes("phx_reply") && f.data.includes('"ok"')), 15000);
  const cMoved = await until(() => C.frames.some((f) => f.data.includes(`study-live:${shared.id}:${key2}`) && f.data.includes("phx_reply") && f.data.includes('"ok"')), 15000);
  const transition = Date.now() - removedAt;
  check("Ann's and Cara's apps join the new private channel", !!aMoved && !!cMoved, `transition complete within ${transition} ms`);
  check("Ben's browser never joins the new channel", !B.frames.some((f) => f.data.includes(`study-live:${shared.id}:${key2}`) && f.data.includes('"ok"')));
  await A.page.click(".st-team-btn").catch(() => {});
  const settled = Date.now();
  await sleep(1000);

  // after: Ann and Cara keep collaborating; Ben's open tab receives nothing about the study
  await moveCursor(A.page, 120);
  const cAfter = await until(() => C.page.evaluate(() => document.querySelector(".cv-cursor em")?.textContent));
  check("after removal: Ann's cursor still reaches Cara", cAfter === "Ann", cAfter ?? "none");
  const cards0 = (await activeOf(A.page)).cards.length;
  await A.page.waitForSelector(".cc-passage");
  await A.page.click(".cc-passage");
  await clickText(A.page, ".insp button", "Add note card");
  await A.page.waitForSelector("#in-title");
  await A.page.type("#in-title", " after removal");
  const cSees = await until(async () => (await studio(C.page))?.studies.find((s) => s.id === shared.id)?.cards.length > cards0, 12000);
  check("after removal: Ann's new card reaches Cara (saves still flow)", !!cSees);
  await sleep(2500);
  const benLive = liveFrames(B.frames, shared.id, settled), benSaves = saveFrames(B.frames, shared.id, settled);
  check("Ben's still-open browser receives no cursor or presence traffic after the transition", benLive.length === 0, `${benLive.length} frame(s)`);
  check("Ben's still-open browser receives no saved changes to the study after the transition", benSaves.length === 0, `${benSaves.length} frame(s)`);
  const exposure = liveFrames(B.frames, shared.id, removedAt).map((f) => f.t - removedAt);
  console.log(`      exposure window: live frames reached Ben ${exposure.length ? `up to ${Math.max(...exposure)} ms` : "never"} after the removal click`);
  const benStudy = (await studio(B.page))?.studies.find((s) => s.id === shared.id);
  check("Ben's Studio no longer shows the study", !benStudy);

  // nothing saved is lost; reconnecting members keep working
  const row = (await admin.from("shared_studies").select("data, version").eq("id", shared.id).single()).data;
  check("no saved study data was lost (the shared copy has every card Ann has)", row.data.cards.length === (await activeOf(A.page)).cards.length, `${row.data.cards.length} cards`);
  await C.page.reload({ waitUntil: "networkidle2" });
  const cBack = await until(() => C.frames.some((f) => f.t > settled + 3000 && f.data.includes(`study-live:${shared.id}:${key2}`) && f.data.includes('"ok"')), 15000);
  check("Cara refreshes and rejoins the live channel", !!cBack);
  await B.page.reload({ waitUntil: "networkidle2" });
  await sleep(2500);
  check("Ben refreshes and gets no live channel for the study", !B.frames.some((f) => f.t > settled + 3000 && f.data.includes(`study-live:${shared.id}`) && f.data.includes('"ok"') && f.data.includes("phx_reply")));
  for (const P of [A, B, C]) check(`no page errors in ${P.first}'s browser`, P.errors.length === 0, P.errors.slice(0, 2).join(" | "));
} catch (e) {
  check("ran to the end", false, String(e?.stack ?? e).slice(0, 300));
} finally {
  for (const c of ctxs) await c.close().catch(() => {});
  await browser.disconnect();
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  console.log(`  (removed ${made.length} test accounts)`);
}
console.log(failed ? `${failed} check(s) FAILED` : "All revocation checks passed.");
process.exit(failed ? 1 : 0);
