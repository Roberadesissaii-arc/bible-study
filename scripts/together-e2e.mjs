// Study together, end to end in two real browsers: two accounts share a study and work on it live.
// Needs a LOCAL Supabase stack (see scripts/together-test.mjs) with this project's migrations, and the app running
// against it (VITE_SUPABASE_URL=http://127.0.0.1:54321 …) — never the real project.
//   node scripts/together-e2e.mjs <app url> <api url> <publishable key> <secret key> [screenshot dir]
// Uses headless Edge on --remote-debugging-port=9333 (see README, Testing). Makes two throwaway accounts and
// deletes them at the end.
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [BASE = "http://127.0.0.1:5176", api, publishable, secret, shots] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE) || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api ?? "") || !publishable || !secret) {
  console.error("Give the LOCAL app url, the LOCAL api url and the local publishable and secret keys."); process.exit(1);
}
const admin = createClient(api, secret, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const until = async (fn, ms = 8000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not yet */ } if (Date.now() - t > ms) return null; await sleep(150); } };

const made = [];
async function account(first) {
  const email = `${first.toLowerCase()}-${Date.now()}@example.test`, password = `pw-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: first, first_name: first } });
  if (error) throw error;
  made.push(data.user.id);
  return { email, password, id: data.user.id, first };
}

const browser = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333" });
const people = [];
async function open(who, viewport) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport(viewport);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // the test server has no AI key on purpose (the built-in guide answers), so /api/guide's 503 is expected
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|WebSocket is closed|status of 503/.test(m.text())) errors.push(m.text()); });
  // which address failed (the console message alone doesn't say): printed for diagnosis, not counted
  page.on("response", (r) => { if (r.status() >= 400 && r.status() !== 503) console.log(`      (${who.first ?? ""} ${r.status()} ${r.request().method()} ${r.url().replace(/(apikey|token)=[^&]+/g, "$1=…").slice(0, 140)})`); });
  await page.goto(BASE + "/", { waitUntil: "networkidle2" });
  // sign in through the app's own dialog
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: "signin" })));
  await page.waitForSelector("#auth-email");
  await page.type("#auth-email", who.email);
  await page.type("#auth-pw", who.password);
  await page.click("button.auth-submit");
  await until(() => page.evaluate(() => !document.querySelector("#auth-email")));
  const p = { ...who, ctx, page, errors };
  people.push(p);
  return p;
}
const studio = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bible-study.v1.studio") || "null"));
const activeOf = async (page) => { const s = await studio(page); return s?.studies.find((x) => x.id === s.activeId) ?? null; };
const clickText = (page, sel, text) => page.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(text)); if (!el) return false; el.click(); return true; }, sel, text);
const shot = (page, name) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null);

try {
  const ann = await account("Ann"), ben = await account("Ben");
  const A = await open(ann, { width: 1440, height: 900 });
  const B = await open(ben, { width: 1440, height: 900 });
  check("two accounts sign in, in two separate browsers", (await A.page.evaluate(() => !!document.querySelector(".acct-btn.in"))) && (await B.page.evaluate(() => !!document.querySelector(".acct-btn.in"))));

  // Ann starts a study and adds a note card of her own
  await A.page.goto(BASE + "/studio", { waitUntil: "networkidle2" });
  await A.page.waitForSelector(".start-card2");
  await clickText(A.page, "button.start-card2", "Hebrews 11");
  await A.page.waitForSelector(".cc-passage");
  await A.page.click(".cc-passage");
  await clickText(A.page, ".insp button", "Add note card");
  await A.page.waitForSelector("#in-title");
  await A.page.click("#in-title", { clickCount: 3 }); await A.page.type("#in-title", "Ann on faith");
  await A.page.type("#in-body", "Faith looks forward.");
  const before = await activeOf(A.page);
  check("Ann has a study with cards and her own note card", before && before.cards.length >= 8 && before.cards.some((c) => c.kind === "note"), `${before?.cards.length} cards`);

  // Ann shares it
  await A.page.click(".st-team-btn");
  await A.page.waitForSelector(".st-share");
  await shot(A.page, "1-share-panel");
  await A.page.click(".st-share");
  const link = await until(() => A.page.evaluate(() => { const t = document.querySelector(".st-url")?.textContent ?? ""; return /join=/.test(t) ? t : null; }), 10000);
  check("Ann shares the study and gets an invite link", !!link, link ? link.replace(/join=.*/, "join=…") : "no link");
  const sharedA = await activeOf(A.page);
  check("the study is marked shared, with Ann as owner", sharedA?.shared?.role === "owner");
  await shot(A.page, "2-shared-owner");

  // Ben opens the link and joins
  await B.page.goto(`http://${link}`, { waitUntil: "networkidle2" });
  const joined = await until(async () => { const s = await activeOf(B.page); return s?.id === sharedA.id ? s : null; }, 12000);
  check("Ben opens the link and joins the same study", !!joined, joined ? `${joined.cards.length} cards` : "not joined");
  check("Ben sees every card Ann made", joined && joined.cards.length === sharedA.cards.length);
  const annNote = await until(() => B.page.evaluate(() => [...document.querySelectorAll(".cc-note")].map((e) => e.textContent).find((t) => t.includes("Ann on faith"))));
  check("Ben can read Ann's note card (shown as her note)", !!annNote && /Ann’s note/.test(annNote) && /Faith looks forward/.test(annNote));
  check("the join link is tidied from Ben's address bar", !B.page.url().includes("join="));
  await sleep(1500);

  // both see each other
  await A.page.click(".st-team-btn"); await sleep(200); await A.page.click(".st-team-btn");
  const annSees = await until(() => A.page.evaluate(() => { const t = document.querySelector(".st-members")?.textContent ?? ""; return /Ben/.test(t) && /here now/i.test(t.split("Ben")[1] ?? "") ? t : null; }));
  check("Ann sees Ben in the study, here now", !!annSees);
  await B.page.goto("about:blank");
  await A.page.hover(".st-members .can-remove");
  await A.page.click(".st-notify");
  await B.page.goto(BASE + "/studio", { waitUntil: "networkidle2" });
  await B.page.waitForSelector(".st-notice");
  check("an away member sees the owner's reminder on returning", /Ann invited you back/.test(await B.page.$eval(".st-notice", (e) => e.textContent)));
  await B.page.click(".st-notice .btn");
  await B.page.waitForSelector(".st-notice", { hidden: true });
  check("opening the reminder brings back the shared canvas", (await activeOf(B.page))?.id === sharedA.id);
  await A.page.hover(".st-members .can-remove");
  await A.page.click(".st-notify");
  await B.page.waitForSelector(".st-notice");
  await B.page.click('[aria-label="Dismiss notification"]');
  await B.page.waitForSelector(".st-notice", { hidden: true });
  check("online reminders arrive and can be dismissed", true);
  await shot(A.page, "3-members");
  await A.page.click(".st-team-btn");

  // Ann moves a card → Ben sees it move
  const target = sharedA.cards.find((c) => c.kind === "passage");
  await A.page.focus(`.cc[data-card-id="${target.id}"]`);
  for (let i = 0; i < 5; i++) await A.page.keyboard.press("ArrowRight");
  const moved = await until(async () => { const s = await activeOf(B.page); const c = s?.cards.find((x) => x.id === target.id); return c && c.x === target.x + 50 ? c : null; });
  check("Ann moves a card and Ben sees it move", !!moved);

  // Ben adds a prompt card → Ann sees it
  const nB = (await activeOf(B.page)).cards.length;
  await B.page.click('[aria-label="Add a prompt card"]');
  await clickText(B.page, ".popover button", "Discuss");
  const gotA = await until(async () => { const s = await activeOf(A.page); return s && s.cards.length === nB + 1 ? s : null; });
  check("Ben adds a card and Ann sees it", !!gotA);

  // both change different cards at the same moment → both changes survive on both sides
  const sA = await activeOf(A.page);
  const [c1, c2] = sA.cards.filter((c) => c.kind === "passage").slice(1, 3);
  await Promise.all([
    A.page.focus(`.cc[data-card-id="${c1.id}"]`).then(() => A.page.keyboard.press("ArrowDown")),
    B.page.focus(`.cc[data-card-id="${c2.id}"]`).then(() => B.page.keyboard.press("ArrowUp")),
  ]);
  const settled = await until(async () => {
    const a = await activeOf(A.page), b = await activeOf(B.page);
    const ok = (s) => s.cards.find((c) => c.id === c1.id).y === c1.y + 10 && s.cards.find((c) => c.id === c2.id).y === c2.y - 10;
    return a && b && ok(a) && ok(b);
  }, 10000);
  check("simultaneous edits on two cards both survive, on both screens", !!settled);

  // Ann asks the Study Guide to build on the canvas → it fills the SHARED study (no new private one), Ben sees it
  const studiesBefore = (await studio(A.page)).studies.length, cardsBefore = (await activeOf(A.page)).cards.length;
  await A.page.click(".ask-pill");
  await A.page.waitForSelector('textarea[aria-label="Message the Study Guide"]');
  await A.page.type('textarea[aria-label="Message the Study Guide"]', "add Ruth, Rahab and Matthew 1:5 to the study");
  await A.page.keyboard.press("Enter");
  // changing a study other people share always needs Ann's own yes (Study Guide action policy, F12)
  const asked = await until(() => A.page.evaluate(() => { const b = [...document.querySelectorAll(".ai-confirm button")].find((x) => x.textContent === "Allow"); if (!b) return false; b.click(); return true; }), 10000);
  check("the Study Guide asks before changing the shared study", !!asked);
  const guided = await until(async () => { const s = await activeOf(A.page); return s && s.cards.length >= cardsBefore + 3 ? s : null; }, 15000);
  check("the Study Guide adds to the shared study Ann has open", !!guided && guided.id === sharedA.id && !!guided.shared, guided ? `${guided.cards.length} cards` : "nothing added");
  check("…without making a new private study", (await studio(A.page)).studies.length === studiesBefore);
  const benGot = await until(async () => { const s = await activeOf(B.page); return s && s.id === sharedA.id && s.cards.length === guided?.cards.length ? s : null; }, 10000);
  check("Ben sees what the Study Guide added", !!benGot);
  await A.page.evaluate(() => document.querySelector('button[aria-label="Close the Study Guide"]')?.click());
  await A.page.keyboard.press("Escape");
  await shot(A.page, "4b-button-live");

  // Ann's cursor shows on Ben's canvas, with her name
  const box = await A.page.$eval(".canvas", (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  for (let i = 0; i < 6; i++) { await A.page.mouse.move(box.x + box.w * 0.55 + i * 6, box.y + box.h * 0.5); await sleep(80); }
  const cur = await until(() => B.page.evaluate(() => document.querySelector(".cv-cursor em")?.textContent));
  check("Ann's cursor appears on Ben's canvas with her name", cur === "Ann", cur ?? "none");
  // Ben selects a card → Ann sees who is on it
  await B.page.click(`.cc[data-card-id="${c2.id}"]`);
  const tag = await until(() => A.page.evaluate((id) => document.querySelector(`.cc[data-card-id="${id}"] .cc-peer`)?.textContent, c2.id));
  check("Ann sees which card Ben is on", tag === "Ben", tag ?? "none");
  await shot(B.page, "4-ben-canvas");
  await shot(A.page, "5-ann-canvas");

  // Ann edits her note → Ben's copy updates
  await A.page.click(`.cc-note`);
  await A.page.waitForSelector("#in-body");
  await A.page.type("#in-body", " Hope is sure.");
  const upd = await until(() => B.page.evaluate(() => [...document.querySelectorAll(".cc-note")].some((e) => e.textContent.includes("Hope is sure."))));
  check("Ann edits her note and Ben's card updates", !!upd);

  // a refresh keeps everything
  await B.page.reload({ waitUntil: "networkidle2" });
  const expected = (await activeOf(A.page)).cards.length;
  const afterReload = await until(async () => { const s = await activeOf(B.page); return s?.shared && s.cards.length === expected ? s : null; });
  check("after a refresh Ben still has the shared study", !!afterReload);

  // phone size
  await B.page.setViewport({ width: 390, height: 844 });
  await B.page.reload({ waitUntil: "networkidle2" });
  await B.page.waitForSelector(".st-team-btn");
  await B.page.click(".st-team-btn");
  const pop = await B.page.$eval(".st-team-pop", (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
  check("the panel fits a phone screen", pop.l >= 0 && pop.r <= pop.w, JSON.stringify(pop));
  await shot(B.page, "6-phone-panel");
  await B.page.click(".st-team-btn");
  await B.page.setViewport({ width: 1440, height: 900 });

  // Ben leaves → the study goes from his Studio; Ann sees him gone
  await B.page.click(".st-team-btn");
  await clickText(B.page, ".st-actions button", "Leave");
  await clickText(B.page, ".st-confirm button", "Leave");
  const gone = await until(async () => !(await studio(B.page)).studies.some((s) => s.id === sharedA.id));
  check("Ben leaves and the study is gone from his Studio", !!gone);
  await A.page.click(".st-team-btn");
  const annAlone = await until(() => A.page.evaluate(() => !/Ben/.test(document.querySelector(".st-members")?.textContent ?? "")));
  check("Ann's list no longer shows Ben", !!annAlone);

  // Ann stops sharing → she keeps her study, as a private one again
  await clickText(A.page, ".st-actions button", "Stop sharing");
  await clickText(A.page, ".st-confirm button", "Stop sharing");
  const priv = await until(async () => { const s = (await studio(A.page)).studies.find((x) => x.id === sharedA.id); return s && !s.shared ? s : null; });
  check("Ann stops sharing and keeps the study as her own", !!priv && priv.cards.length === expected);
  const row = await admin.from("shared_studies").select("id").eq("id", sharedA.id);
  check("nothing of it is left in the shared table", (row.data ?? []).length === 0);

  for (const p of people) check(`no errors in ${p.first}'s browser`, p.errors.length === 0, p.errors.slice(0, 3).join(" | "));
} catch (e) {
  check("run completed", false, e.stack?.split("\n").slice(0, 3).join(" "));
} finally {
  for (const p of people) await p.ctx.close().catch(() => {});
  browser.disconnect();
  for (const id of made) await admin.auth.admin.deleteUser(id);
}
console.log(failed ? `${failed} check(s) FAILED` : "All Study together end-to-end checks passed.");
process.exit(failed ? 1 : 0);
