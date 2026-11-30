// Huddle, end to end in three real browsers: a host on a big screen and two players on phones play a whole game.
// Needs a LOCAL Supabase stack with this project's migrations and the app running against it (see
// scripts/together-e2e.mjs) — never the real project. Players are guests, as at a real gathering.
//   node scripts/huddle-e2e.mjs <app url> <api url> <publishable key> <secret key> [screenshot dir]
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

const [BASE = "http://127.0.0.1:5176", api, publishable, secret, shots] = process.argv.slice(2);
const FACES_ON = !!process.env.HUDDLE_AVATAR; // faces at join: only once the avatar migration is in the local stack
const SCREENS_ON = !!process.env.HUDDLE_SCREENS; // a TV and the phone remote: only once the screens migration is in the local stack
const GOOGLE = !!process.env.HUDDLE_CAST_APP; // the app runs with VITE_CAST_APP_ID=TESTAPP1: casting goes through Google Cast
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
  // Google's Cast sender script, stood in for from the first page on (so the real one is never fetched); it only acts
  // when the host taps Cast to a TV. The browser's list of Chromecasts would open at requestSession.
  if (GOOGLE) await H.page.evaluateOnNewDocument(() => {
    window.__castTerminated = false;
    window.cast = { framework: { CastContext: { getInstance: () => ({
      setOptions: (o) => { window.__castOpts = o; },
      requestSession: () => { window.__castAsked = true; return Promise.resolve(null); },
      getCurrentSession: () => ({ addMessageListener: (ns, f) => { window.__castNs = ns; window.__castListener = (e) => f(ns, e.data); } }),
      endCurrentSession: (stop) => { window.__castTerminated = stop === true; },
    }) } } };
  });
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
  const { data: ps } = await admin.from("huddle_players").select("user_id").eq("game_id", gameId);
  ps.forEach((p) => uids.add(p.user_id));

  // ── a TV and the phone as the remote (needs supabase/migrations/20261203000000_huddle_screens.sql in the local stack) ──
  if (SCREENS_ON) {
    const T = await open("TV", { width: 1920, height: 1080 });
    const tvReads = [];
    T.page.on("request", (r) => { if (/\/rest\/v1\/huddle_(questions|answers)/.test(r.url())) tvReads.push(r.url()); });
    await T.page.goto(BASE + "/tv", { waitUntil: "networkidle2" });
    const tvCode = await until(async () => { const t = (await text(T.page, ".hd-tv-code")).trim(); return /^[A-Z]{4}$/.test(t) ? t : null; }, 15000);
    check("the TV opens /tv and shows a 4-letter code", !!tvCode, tvCode ?? "");
    const { data: tvRow } = await admin.from("huddle_screens").select("user_id").eq("code", tvCode).single();
    uids.add(tvRow.user_id);
    await shot(T.page, "12-tv-pair-1080");
    // the host, on a phone this time, hosts a new game and puts it on the TV
    await H.page.setViewport({ width: 390, height: 844 });
    await H.page.goto(BASE + "/practice?tab=huddle", { waitUntil: "networkidle2" });
    await H.page.waitForSelector(".hd-host-btn");
    await H.page.$eval(".hd-host-btn", (b) => b.click()); // (on a phone the bottom bar can sit over it)
    await H.page.waitForSelector(".hd-digits", { timeout: 15000 }).catch(async (e) => { throw new Error(`${e.message} — ${await text(H.page, ".toast")}`); });
    const pin2 = (await text(H.page, ".hd-digits")).replace(/\D/g, "");
    const game2 = H.page.url().split("/play/")[1];
    const key2 = ((await admin.from("huddle_questions").select("idx, data").eq("game_id", game2).order("idx")).data ?? []).map((q) => q.data.answer);
    await H.page.click(".hd-tv-btn");
    await H.page.waitForSelector("#hd-tv-code");
    await H.page.type("#hd-tv-code", tvCode.toLowerCase());
    await shot(H.page, "13-host-pair-390");
    await H.page.click(".hd-pair .hd-pair-go");
    check("after typing the TV's code, the host's phone becomes the remote", !!(await until(() => H.page.$(".hd-remote"))));
    const tvPin = await until(async () => { const t = (await text(T.page, ".hd-tv .hd-s-lobby .hd-digits")).replace(/\D/g, ""); return t.length === 6 ? t : null; });
    check("the TV shows the game's lobby with its code", tvPin === pin2, `${tvPin} / ${pin2}`);
    check("the TV has no host controls (no Start, End or Remove)", !(await T.page.$(".hd-tv .hd-start, .hd-tv .hd-end, .hd-tv .hd-face-x, .hd-tv .hd-tv-btn")));
    await A.page.goto(`${BASE}/play?pin=${pin2}`, { waitUntil: "networkidle2" });
    await A.page.waitForSelector("#hd-name");
    await A.page.click("#hd-name"); await A.page.keyboard.down("Control"); await A.page.keyboard.press("a"); await A.page.keyboard.up("Control"); await A.page.keyboard.press("Backspace");
    await A.page.type("#hd-name", "Ann");
    await A.page.click(".hd-join-btn");
    await until(() => A.page.evaluate(() => /You’re/.test(document.querySelector(".hd-me h2")?.textContent ?? "")));
    check("a player who joins appears on the TV and on the remote", !!(await until(() => T.page.evaluate(() => /Ann/.test(document.querySelector(".hd-tv .hd-faces")?.textContent ?? "")))) && !!(await until(() => H.page.evaluate(() => /Ann/.test(document.querySelector(".hd-remote .hd-faces")?.textContent ?? "")))));
    await shot(T.page, "14-tv-lobby-1080");
    await T.page.setViewport({ width: 1280, height: 720 }); await sleep(300); await shot(T.page, "15-tv-lobby-720"); await T.page.setViewport({ width: 1920, height: 1080 });
    await shot(H.page, "16-remote-lobby-390");
    const fits = () => T.page.evaluate(() => { const s = document.querySelector(".hd-tv > .hd-stage"); return !!s && s.scrollHeight <= s.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth; });
    check("the TV lobby fits the screen with nothing cut off", await fits());

    // the remote starts the quiz; the TV shows the question, never the answer
    await H.page.click(".hd-rm-go");
    check("Start on the remote shows the first question on the TV, with its timer", !!(await until(() => T.page.$(".hd-tv .hd-tiles"))) && !!(await T.page.$(".hd-tv .hd-ring")));
    check("the TV doesn't know the answer before the reveal", !(await T.page.$(".hd-tv .hd-tile.right")) && !(await T.page.evaluate(() => document.querySelector(".hd-tv")?.innerHTML.includes("correct)"))));
    const tvQ = await text(T.page, ".hd-tv .hd-q-main"), rmQ = await text(H.page, ".hd-rm-q");
    check("the remote shows the same question, a timer and the answer count", tvQ === rmQ && !!(await H.page.$(".hd-remote .hd-ring")), tvQ);
    await until(() => A.page.$(".hd-tile"));
    await A.page.click(`.hd-tile.t${key2[0]}`);
    const tvCount = await until(async () => (await T.page.$eval(".hd-tv .hd-mid-count b", (e) => Number(e.textContent)).catch(() => 0)) >= 1, 8000);
    const rmCount = await until(async () => (await H.page.$eval(".hd-remote .hd-mid-count b", (e) => Number(e.textContent)).catch(() => 0)) >= 1, 8000);
    check("the TV and the remote count the answer as it comes in", !!tvCount && !!rmCount);
    check("the TV question screen fits at 1080p", await fits());
    await shot(T.page, "17-tv-question-1080");
    await T.page.setViewport({ width: 1280, height: 720 }); await sleep(300);
    check("…and at 720p", await fits());
    await shot(T.page, "18-tv-question-720"); await T.page.setViewport({ width: 1920, height: 1080 });
    await shot(H.page, "19-remote-question-390");
    // Show the answer on the remote → the TV reveals
    await H.page.click(".hd-rm-go");
    check("Show the answer on the remote reveals it on the TV, with the chart", !!(await until(() => T.page.$(".hd-tv .hd-tiles.revealed"))) && !!(await T.page.$(".hd-tv .hd-chart .hd-bar.right")) && !!(await T.page.$(`.hd-tv .hd-tile.t${key2[0]}.right`)));
    const rmAns = await until(() => H.page.evaluate(() => document.querySelector(".hd-rm-answer")?.textContent));
    check("the remote shows the right answer once it's revealed", !!rmAns && rmAns.startsWith("ABCD"[key2[0]] + ":"), rmAns ?? "");
    await sleep(900);
    check("the TV reveal fits the screen", await fits());
    await shot(T.page, "20-tv-reveal-1080");
    await shot(H.page, "21-remote-reveal-390");
    await H.page.click(".hd-rm-go");
    const tvTop = await until(async () => { const t = await text(T.page, ".hd-tv .hd-board li:first-child b"); return t || null; });
    check("Leaderboard on the remote shows the leaderboard on the TV", tvTop === "Ann", tvTop ?? "");
    await sleep(1100);
    await shot(T.page, "22-tv-leaderboard-1080");
    for (let i = 1; i < key2.length; i++) {
      await H.page.click(".hd-rm-go"); // next question
      await until(() => A.page.$(".hd-tile"));
      await A.page.click(`.hd-tile.t${key2[i]}`);
      await until(() => A.page.evaluate(() => /Locked in/.test(document.querySelector(".hd-locked")?.textContent ?? "")));
      await until(async () => (await H.page.$eval(".hd-remote .hd-mid-count b", (e) => Number(e.textContent)).catch(() => 0)) >= 1, 5000);
      await H.page.click(".hd-rm-go"); // show the answer
      await until(() => T.page.$(".hd-tv .hd-tiles.revealed"));
      await until(() => H.page.$(".hd-rm-answer"));
      await H.page.click(".hd-rm-go"); // leaderboard or final results
      if (i < key2.length - 1) await until(() => T.page.$(".hd-tv .hd-board"));
    }
    const tvWin = await until(async () => (await text(T.page, ".hd-tv .hd-pod.p1 .hd-pod-name")) || null);
    check("after the last question the TV shows the podium", tvWin === "Ann", tvWin ?? "");
    await sleep(1200);
    check("the TV podium fits the screen", await fits());
    await shot(T.page, "23-tv-podium-1080");
    await T.page.setViewport({ width: 1280, height: 720 }); await sleep(300); await shot(T.page, "24-tv-podium-720"); await T.page.setViewport({ width: 1920, height: 1080 });
    await shot(H.page, "25-remote-end-390");
    check("the TV never asked for the answer key or anyone's answers", tvReads.length === 0, tvReads.slice(0, 2).join(" "));
    // Play again keeps the TV; then the host takes the game back onto the phone
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-remote button")].find((b) => /Play again/.test(b.textContent))?.click());
    const game3 = await until(() => { const id = H.page.url().split("/play/")[1]; return id && id !== game2 ? id : null; }, 15000);
    const pin3 = game3 ? (await admin.from("huddle_games").select("pin").eq("id", game3).single()).data?.pin : null;
    const tvPin3 = await until(async () => { const t = (await text(T.page, ".hd-tv .hd-s-lobby .hd-digits")).replace(/\D/g, ""); return t === pin3 ? t : null; }, 12000);
    check("Play again on the remote moves the TV to the new game", !!pin3 && tvPin3 === pin3 && !!(await until(() => H.page.$(".hd-remote"))), `${tvPin3} / ${pin3}`);
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-remote button")].find((b) => /Show it here instead/.test(b.textContent))?.click());
    check("Show it here instead puts the stage back on the host's screen", !!(await until(() => H.page.$(".hd-stage.hd-s-lobby"))));
    check("…and the TV shows its code again", !!(await until(async () => /^[A-Z]{4}$/.test((await text(T.page, ".hd-tv-code")).trim()), 12000)));
    // casting (Chromecast): no Cast device here, so the browser's casting is stood in for on both ends and the test
    // carries the message between them, as the browser would. With HUDDLE_CAST_APP=1 (the app runs with a
    // VITE_CAST_APP_ID) it's Google Cast: our receiver app on the Chromecast; otherwise the Presentation API.

    const C = await open("Cast TV", { width: 1920, height: 1080 });
    await C.page.evaluateOnNewDocument((google) => {
      window.__sent = [];
      if (google) {
        // Google's Cast receiver script, stood in for: records how it was started and what it sends
        window.cast = { framework: {
          system: { MessageType: { JSON: "json" } },
          CastReceiverOptions: class {},
          CastReceiverContext: { getInstance: () => ({ start: (o) => { window.__rxOptions = o; }, sendCustomMessage: (ns, to, data) => window.__sent.push(JSON.stringify({ ns, to, ...data })) }) },
        } };
      } else {
        const conn = { state: "connected", send: (s) => window.__sent.push(s), terminate() {}, addEventListener() {} };
        Object.defineProperty(navigator, "presentation", { configurable: true, value: { receiver: { connectionList: Promise.resolve({ connections: [conn], onconnectionavailable: null }) } } });
      }
    }, GOOGLE);
    await C.page.goto(BASE + (GOOGLE ? "/tv?receiver=1" : "/tv?cast=1"), { waitUntil: "networkidle2" });
    const sent = await until(() => C.page.evaluate(() => { const m = window.__sent.at(-1); return m ? JSON.parse(m).code : null; }), 15000);
    check(`a cast TV (${GOOGLE ? "our Cast receiver app" : "Presentation API"}) sends its code to the device that cast it, and asks nobody to press anything`, /^[A-Z]{4}$/.test(sent ?? "") && /Connecting to the/.test(await text(C.page, ".hd-tv-pair")) && !(await C.page.$(".hd-tv-ok")), sent ?? "");
    if (GOOGLE) {
      const rx = await C.page.evaluate(() => ({ o: window.__rxOptions, last: JSON.parse(window.__sent.at(-1)) }));
      check("the receiver keeps the Chromecast from closing it and talks on Huddle's own channel", rx.o?.disableIdleTimeout === true && rx.o?.customNamespaces?.["urn:x-cast:app.biblestudy.huddle"] === "json" && rx.last.ns === "urn:x-cast:app.biblestudy.huddle" && rx.last.to === undefined, JSON.stringify(rx));
    }
    const { data: castRow } = await admin.from("huddle_screens").select("user_id").eq("code", sent).single();
    uids.add(castRow.user_id);
    if (!GOOGLE) await H.page.evaluate(() => {
      window.__castTerminated = false;
      window.PresentationRequest = class { constructor(urls) { window.__castUrl = urls[0]; } start() { return Promise.resolve({ state: "connected", send() {}, terminate() { window.__castTerminated = true; }, addEventListener(t, f) { window.__castListener = f; } }); } };
    });
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-stage button")].find((b) => /Show on TV/.test(b.textContent))?.click());
    await H.page.waitForSelector(".hd-cast-btn");
    await shot(H.page, "26-host-cast-390");
    await H.page.click(".hd-cast-btn");
    await until(() => H.page.evaluate(() => !!window.__castListener));
    if (GOOGLE) check("Cast to a TV starts our receiver app (the app ID) and listens on Huddle's channel", await H.page.evaluate(() => window.__castAsked && window.__castOpts?.receiverApplicationId === "TESTAPP1" && window.__castNs === "urn:x-cast:app.biblestudy.huddle"));
    else check("Cast to a TV asks the browser to show /tv?cast=1", /\/tv\?cast=1$/.test(await H.page.evaluate(() => window.__castUrl)));
    await H.page.evaluate((code) => window.__castListener({ data: JSON.stringify({ code }) }), sent);
    check("the code from the cast TV pairs it by itself: the host's screen becomes the remote", !!(await until(() => H.page.$(".hd-remote"))));
    const castPin = await until(async () => { const t = (await text(C.page, ".hd-tv .hd-s-lobby .hd-digits")).replace(/\D/g, ""); return t === pin3 ? t : null; }, 12000);
    check("…and the cast TV shows the game", castPin === pin3, `${castPin} / ${pin3}`);
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-remote button")].find((b) => /Show it here instead/.test(b.textContent))?.click());
    check("Show it here instead stops casting", !!(await until(() => H.page.evaluate(() => window.__castTerminated))) && !!(await until(() => H.page.$(".hd-stage.hd-s-lobby"))));
    await H.page.evaluate(() => [...document.querySelectorAll(".hd-stage button")].find((b) => /End game/.test(b.textContent))?.click());
    await until(() => /practice/.test(H.page.url()));
  }
  for (const P of people) check(`no errors in ${P.name}'s browser`, P.errors.length === 0, P.errors.slice(0, 2).join(" | "));
} catch (e) {
  check("run completed", false, e.stack?.split("\n").slice(0, 3).join(" "));
} finally {
  for (const p of people) await p.ctx.close().catch(() => {});
  browser.disconnect();
  for (const id of uids) await admin.auth.admin.deleteUser(id);
}
console.log(failed ? `${failed} check(s) FAILED` : "All Huddle end-to-end checks passed.");
process.exit(failed ? 1 : 0);
