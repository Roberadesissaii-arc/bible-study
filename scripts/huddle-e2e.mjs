// Huddle, end to end in three real browsers: a host on a big screen and two players on phones play a whole game.
// Needs a LOCAL Supabase stack with this project's migrations and the app running against it (see
// scripts/together-e2e.mjs) — never the real project. Players are guests, as at a real gathering.
//   node scripts/huddle-e2e.mjs <app url> <api url> <publishable key> <secret key> [screenshot dir]
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [BASE = "http://127.0.0.1:5176", api, publishable, secret, shots] = process.argv.slice(2);
const FACES_ON = !!process.env.HUDDLE_AVATAR; // faces at join: only once the avatar migration is in the local stack
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE) || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api ?? "") || !publishable || !secret) {
  console.error("Give the LOCAL app url, the LOCAL api url and the local publishable and secret keys."); process.exit(1);
}
const admin = createClient(api, secret, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const until = async (fn, ms = 10000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* not yet */ } if (Date.now() - t > ms) return null; await sleep(150); } };
const browser = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333" });
const people = [];
async function open(name, viewport) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport(viewport);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|WebSocket is closed/.test(m.text())) errors.push(m.text()); });
  page.on("response", async (r) => { if (r.status() >= 400 && process.env.HUDDLE_DEBUG) console.log(`  [${name}] ${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, "")} ${r.request().postData() ?? ""} → ${(await r.text().catch(() => "")).slice(0, 160)}`); });
  const p = { name, ctx, page, errors }; people.push(p); return p;
}
const text = (page, sel) => page.$eval(sel, (e) => e.textContent).catch(() => "");
const shot = (page, n) => (shots ? page.screenshot({ path: `${shots}/${n}.png` }) : null);
const uids = new Set();

try {
  const H = await open("host", { width: 1440, height: 900 });
  const A = await open("Ann", { width: 390, height: 844 });
  const B = await open("Ben", { width: 390, height: 844 });

  // the host picks a quiz and hosts it
  await H.page.goto(BASE + "/practice?tab=huddle", { waitUntil: "networkidle2" });
  await H.page.waitForSelector(".hd-choose-btn");
  await shot(H.page, "1-huddle-home");
  // the quiz is chosen from the dropdown in the hero's bottom-right corner
  await H.page.click(".hd-choose-btn");
  await H.page.waitForSelector(".hd-choose-pop .select-opt");
  const picks = await H.page.$$eval(".hd-choose-pop .select-opt span", (e) => e.map((x) => x.textContent));
  check("the quiz dropdown lists the ready-made quizzes and Make one with AI", picks.length >= 6 && /Make one with AI/.test(picks.at(-1)), picks.join(" | "));
  await H.page.evaluate(() => [...document.querySelectorAll(".hd-choose-pop .select-opt")].find((b) => b.textContent.includes("By faith"))?.click());
  const featured = await until(() => H.page.evaluate(() => (document.querySelector(".hd-feature h3")?.textContent === "By faith" ? "By faith" : null)));
  check("choosing a quiz shows it as the featured quiz", !!featured);
  await H.page.click(".hd-host-btn");
  await H.page.waitForSelector(".hd-digits", { timeout: 15000 });
  const pin = (await text(H.page, ".hd-digits")).replace(/\D/g, "");
  check("hosting shows a 6-digit code on a big lobby screen, without a link", /^\d{6}$/.test(pin) && !/\/play/.test(await text(H.page, ".hd-stage")), pin);
  const gameId = H.page.url().split("/play/")[1];
  const { data: game } = await admin.from("huddle_games").select("host_id").eq("id", gameId).single();
  uids.add(game.host_id);
  const { data: qs } = await admin.from("huddle_questions").select("idx, data").eq("game_id", gameId).order("idx");
  const key = qs.map((q) => q.data.answer);

  // two players join on their phones
  for (const [P, nick] of [[A, "Ann"], [B, "Ben"]]) {
    await P.page.goto(`${BASE}/play?pin=${pin}`, { waitUntil: "networkidle2" });
    await P.page.waitForSelector("#hd-name");
    await P.page.click("#hd-name", { clickCount: 3 }); await P.page.type("#hd-name", nick);
    // Ann picks a face (needs supabase/migrations/20261201000000_huddle_avatar.sql); Ben leaves it on Auto
    if (FACES_ON && nick === "Ann") await P.page.click('.hd-face-pick button[aria-label="Esther"]');
    await P.page.click(".hd-join-btn");
    await until(() => P.page.evaluate(() => /You’re/.test(document.querySelector(".hd-me h2")?.textContent ?? "")));
  }
  check("two players join with the code from their phones", /You’re/.test(await text(A.page, ".hd-me h2")) && /You’re/.test(await text(B.page, ".hd-me h2")));
  await shot(A.page, "2-player-lobby");
  const chips = await until(async () => { const c = await H.page.$$eval(".hd-faces .hd-face-name", (e) => e.map((x) => x.textContent)); return c.length === 2 ? c : null; });
  check("the host sees both names appear live", !!chips, chips?.join(", "));
  check("every player in the lobby has an illustrated face", (await H.page.$$(".hd-faces .hd-face img")).length === 2);
  if (FACES_ON) {
    const faces = await H.page.$$eval(".hd-faces > *", (els) => els.map((e) => [e.textContent.trim(), e.querySelector(".hd-face img")?.getAttribute("src") ?? ""]));
    const ann = faces.find(([t]) => /Ann/.test(t))?.[1] ?? "", ben = faces.find(([t]) => /Ben/.test(t))?.[1] ?? "";
    check("the host sees the face Ann picked; Ben on Auto gets one picked for him", /\/esther\.webp$/.test(ann) && /\/people\/thumb\/[a-z-]+\.webp$/.test(ben), `Ann ${ann} · Ben ${ben}`);
  }
  await shot(H.page, "3-host-lobby");

  // question 1: Ann right, Ben wrong → the question stays open until its time is up, then the host's screen reveals
  await H.page.click(".hd-start");
  await until(() => H.page.$(".hd-tiles"));
  check("starting shows the first question with a timer", !!(await H.page.$(".hd-ring")));
  await until(() => A.page.$(".hd-tile"));
  const playerSeesAnswer = await A.page.evaluate(() => !!document.querySelector(".hd-tile.right"));
  check("players see the question but not which answer is right", !playerSeesAnswer);
  await shot(H.page, "4-host-question");
  await shot(A.page, "5-player-question");
  await A.page.click(`.hd-tile.t${key[0]}`);
  await until(() => A.page.evaluate(() => /Locked in/.test(document.querySelector(".hd-locked")?.textContent ?? "")));
  check("after answering, the player sees Locked in", true);
  await until(() => B.page.$(".hd-tile"));
  await B.page.click(`.hd-tile.t${(key[0] + 1) % 4 < (await B.page.$$(".hd-tile")).length ? (key[0] + 1) % 4 : 0}`);
  await until(() => H.page.evaluate(() => /Everyone has answered/.test(document.querySelector(".hd-answered")?.textContent ?? "")), 8000);
  await sleep(1500);
  check("when everyone has answered, the timer keeps running (no early close)", !!(await H.page.$(".hd-ring")) && !(await H.page.$(".hd-tiles.revealed")));
  const revealed = await until(() => H.page.$(".hd-tiles.revealed"), 26000);
  check("when the time is up, the host's screen reveals the answer and a chart of the counts", !!revealed && !!(await H.page.$(".hd-tile.right")) && (await H.page.$$(".hd-chart .hd-bar")).length >= 2 && !!(await H.page.$(".hd-chart .hd-bar.right")));
  await shot(H.page, "6-host-reveal");
  const aRes = await until(() => A.page.evaluate(() => document.querySelector(".hd-result")?.className.includes("right") && document.querySelector(".hd-result p")?.textContent));
  const bRes = await until(() => B.page.evaluate(() => document.querySelector(".hd-result")?.className.includes("wrong") && document.querySelector(".hd-result h2")?.textContent));
  check("Ann's phone says Correct with her points", !!aRes && /\+\d{3,4} points/.test(aRes), aRes ?? "");
  check("Ben's phone says Not this time and shows the right answer", !!bRes);
  await shot(A.page, "7-player-correct");
  await shot(B.page, "8-player-wrong");

  // leaderboard, then the rest of the questions (Ann keeps answering, Ben stops)
  await H.page.evaluate(() => [...document.querySelectorAll(".hd-next .btn.primary")].find((b) => /Leaderboard/.test(b.textContent))?.click());
  await until(() => H.page.$(".hd-board"));
  const top = await text(H.page, ".hd-board li:first-child b");
  check("the leaderboard puts Ann first", top === "Ann", top);
  await sleep(1100); // let the rise animation finish
  await shot(H.page, "9-host-leaderboard");
  for (let i = 1; i < key.length; i++) {
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-next .btn.primary")].find((b) => /Next question/.test(b.textContent))?.click());
    await until(() => A.page.$(".hd-tile"));
    if (i === 1) {
      // regression: everyone answered the last question, so a stale count once closed this one at once
      await sleep(1800);
      check("a new question stays open until people answer (no carried-over count)", !!(await H.page.$(".hd-ring")) && !(await H.page.$(".hd-tiles.revealed")));
    }
    await A.page.click(`.hd-tile.t${key[i]}`);
    // let the answer land before the host closes the question (a tap after closing is refused, as it should be)
    await until(() => A.page.evaluate(() => /Locked in/.test(document.querySelector(".hd-locked")?.textContent ?? "")));
    await until(async () => (await H.page.$eval(".hd-answered b", (e) => Number(e.textContent)).catch(() => 0)) >= 1, 5000);
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-next button")].find((b) => /Show the answer/.test(b.textContent))?.click());
    await until(() => H.page.$(".hd-tiles.revealed"));
    const last = i === key.length - 1;
    await H.page.evaluate((last) => [...document.querySelectorAll(".hd-next .btn.primary")].find((b) => (last ? /Final results/ : /Leaderboard/).test(b.textContent))?.click(), last);
    if (!last) await until(() => H.page.$(".hd-board"));
  }
  const podium = await until(() => H.page.$(".hd-podium"));
  check("after the last question the host shows the podium", !!podium);
  const first = await text(H.page, ".hd-pod.p1 .hd-pod-name");
  check("Ann wins", first === "Ann", first);
  await sleep(1100); // let the rise animation finish
  await shot(H.page, "10-host-podium");
  const aEnd = await until(() => A.page.evaluate(() => document.querySelector(".hd-me h2")?.textContent));
  check("Ann's phone shows her final place", /#1/.test(aEnd ?? ""), aEnd ?? "");
  await sleep(1100); // let the rise animation finish
  await shot(A.page, "11-player-end");
  const { data: scores } = await admin.from("huddle_players").select("nickname, score").eq("game_id", gameId);
  const sc = Object.fromEntries(scores.map((p) => [p.nickname, p.score]));
  check("the scores in the database match: Ann scored on every question, Ben only lost", sc.Ann > 500 * key.length && sc.Ben === 0, JSON.stringify(sc));
  for (const P of people) check(`no errors in ${P.name}'s browser`, P.errors.length === 0, P.errors.slice(0, 2).join(" | "));
  const { data: ps } = await admin.from("huddle_players").select("user_id").eq("game_id", gameId);
  ps.forEach((p) => uids.add(p.user_id));
} catch (e) {
  check("run completed", false, e.stack?.split("\n").slice(0, 3).join(" "));
} finally {
  for (const p of people) await p.ctx.close().catch(() => {});
  browser.disconnect();
  for (const id of uids) await admin.auth.admin.deleteUser(id);
}
console.log(failed ? `${failed} check(s) FAILED` : "All Huddle end-to-end checks passed.");
process.exit(failed ? 1 : 0);
