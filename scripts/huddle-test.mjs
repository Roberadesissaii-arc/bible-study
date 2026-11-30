// Huddle (live quiz): security, scoring and live-update checks against a LOCAL Supabase stack (never the real project).
//   node scripts/huddle-test.mjs <api url> <publishable key> <secret key>
// Signs in four guests (a host, two players, an outsider), plays a short game through the same API the app uses,
// and checks every rule in supabase/migrations/*_huddle.sql. The guest accounts are deleted at the end.
import { createClient } from "@supabase/supabase-js";

const [url, publishable, secret] = process.argv.slice(2);
if (!url || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !publishable || !secret) {
  console.error("Give the LOCAL api url (http://127.0.0.1:<port>), the publishable key and the secret key from `supabase status`.");
  process.exit(1);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secret, opts);
let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { console.log(`  ✗ ${m}`); failed++; };
const expect = (cond, m) => (cond ? ok(m) : bad(m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errOf = (r) => r.error?.message ?? "";
const made = [];
async function guest() {
  const c = createClient(url, publishable, opts);
  const { data, error } = await c.auth.signInAnonymously();
  if (error) throw error;
  made.push(data.user.id);
  return { c, id: data.user.id };
}
const Q = [
  { text: "Who built the ark?", options: ["Noah", "Moses", "Abraham", "David"], answer: 0, time: 20, ref: "Genesis 6:14" },
  { text: "Where was Jesus born?", options: ["Nazareth", "Bethlehem", "Jerusalem"], answer: 1, time: 20, ref: "Luke 2:4-7" },
];

try {
  const H = await guest(), P1 = await guest(), P2 = await guest(), O = await guest();

  // hosting
  expect(/bad_question/.test(errOf(await H.c.rpc("huddle_create", { p_title: "Bad", p_questions: [{ text: "x", options: ["only one"], answer: 0 }] }))), "a question with fewer than 2 options is refused");
  expect(/bad_question/.test(errOf(await H.c.rpc("huddle_create", { p_title: "Bad", p_questions: [{ text: "x", options: ["a", "b"], answer: 5 }] }))), "an answer that isn't one of the options is refused");
  expect(/bad_questions/.test(errOf(await H.c.rpc("huddle_create", { p_title: "Big", p_questions: Array.from({ length: 31 }, () => Q[0]) }))), "more than 30 questions is refused");
  const made1 = await H.c.rpc("huddle_create", { p_title: "Test night", p_questions: Q });
  const game = made1.data?.[0];
  expect(!made1.error && game && /^\d{6}$/.test(game.pin), "a guest hosts a game and gets a 6-digit code");
  const gid = game.id, pin = game.pin;

  // before joining, nothing is visible
  expect(((await O.c.from("huddle_games").select("id").eq("id", gid)).data ?? []).length === 0, "someone not in the game can't see it");
  expect(/game_not_found/.test(errOf(await P1.c.rpc("huddle_join", { p_pin: "000000" === pin ? "111111" : "000000", p_nick: "Ann" }))), "a wrong code is refused");
  expect(/bad_nickname/.test(errOf(await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "   " }))), "an empty nickname is refused");
  expect((await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ann" })).data === gid, "a player joins with the code and a nickname");
  expect(/nickname_taken/.test(errOf(await P2.c.rpc("huddle_join", { p_pin: pin, p_nick: "ann" }))), "a nickname already in the game is refused (any capitals)");
  expect((await P2.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ben" })).data === gid, "a second player joins");
  expect((await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ann" })).data === gid, "joining again is harmless");
  // faces (supabase/migrations/20261201000000_huddle_avatar.sql): run these once that migration is in the local stack
  if (process.env.HUDDLE_AVATAR) {
    expect(/bad_avatar/.test(errOf(await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ann", p_avatar: "Ruth; drop" }))), "a face that isn't a portrait id is refused");
    expect((await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ann", p_avatar: "ruth" })).data === gid, "a player can pick a face when joining");
    const row = (await H.c.from("huddle_players").select("avatar").eq("game_id", gid).eq("user_id", P1.id).single()).data;
    expect(row?.avatar === "ruth", "the host sees the face the player picked");
    await P1.c.rpc("huddle_join", { p_pin: pin, p_nick: "Ann" });
    expect((await H.c.from("huddle_players").select("avatar").eq("game_id", gid).eq("user_id", P1.id).single()).data?.avatar === null, "joining again with Auto clears it");
  }
  const seenPlayers = (await H.c.from("huddle_players").select("nickname").eq("game_id", gid)).data ?? [];
  expect(seenPlayers.length === 2, "the host sees both players");
  expect(((await P1.c.from("huddle_questions").select("data").eq("game_id", gid)).data ?? []).length === 0, "a player can never read the answer key");
  expect(((await H.c.from("huddle_questions").select("data").eq("game_id", gid)).data ?? []).length === 2, "the host can");

  // only the host runs the game
  expect(/not_host/.test(errOf(await P1.c.rpc("huddle_advance", { p_game: gid }))), "a player can't move the game on");
  expect(/question_closed/.test(errOf(await P1.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 0 }))), "nobody can answer before the question opens");

  // live: players hear the game move on
  let heard = 0;
  const ch = P1.c.channel(`hg-${gid}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "huddle_games", filter: `id=eq.${gid}` }, () => { heard++; });
  await P1.c.realtime.setAuth();
  await new Promise((res) => ch.subscribe((s) => { if (s === "SUBSCRIBED") res(); }));
  await sleep(1200);

  expect((await H.c.rpc("huddle_advance", { p_game: gid })).data === "question", "the host opens the first question");
  for (let i = 0; i < 30 && !heard; i++) await sleep(150);
  expect(heard > 0, "players get the open question live");
  const g1 = (await P1.c.from("huddle_games").select("state, q_index, current").eq("id", gid).single()).data;
  expect(g1.state === "question" && g1.current?.text === Q[0].text && g1.current.options.length === 4 && !("answer" in g1.current), "the open question reaches players without its answer");

  // answering and scoring
  expect(/bad_choice/.test(errOf(await P1.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 9 }))), "an answer that isn't an option is refused");
  expect(/not_in_game/.test(errOf(await O.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 0 }))), "someone not in the game can't answer");
  expect(!(await P1.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 0 })).error, "a player answers");
  expect(/already_answered/.test(errOf(await P1.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 1 }))), "…only once");
  await P2.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 2 });
  const sc = Object.fromEntries(((await H.c.from("huddle_players").select("nickname, score, streak").eq("game_id", gid)).data ?? []).map((p) => [p.nickname, p]));
  expect(sc.Ann.score >= 900 && sc.Ann.score <= 1000 && sc.Ann.streak === 1, `a fast correct answer scores 900–1000 (${sc.Ann.score})`);
  expect(sc.Ben.score === 0 && sc.Ben.streak === 0, "a wrong answer scores nothing");
  expect(((await P2.c.from("huddle_answers").select("user_id").eq("game_id", gid)).data ?? []).length === 1, "a player sees only their own answers");
  expect(!!(await P1.c.from("huddle_players").update({ score: 99999 }).eq("game_id", gid).eq("user_id", P1.id)).error
    || (await H.c.from("huddle_players").select("score").eq("game_id", gid).eq("user_id", P1.id).single()).data.score === sc.Ann.score, "a player can't change their own score");
  expect(!!(await P1.c.from("huddle_answers").insert({ game_id: gid, idx: 1, user_id: P1.id, choice: 1, correct: true, points: 1000, ms: 1 })).error, "a player can't write an answer directly");

  // reveal and the next question
  expect((await H.c.rpc("huddle_advance", { p_game: gid })).data === "reveal", "the host closes the question");
  const rv = (await P2.c.from("huddle_games").select("reveal").eq("id", gid).single()).data.reveal;
  expect(rv.answer === 0 && JSON.stringify(rv.counts) === "[1,0,1,0]" && rv.answered === 2, "the reveal shows the answer and how many chose each option");
  expect(/question_closed/.test(errOf(await P2.c.rpc("huddle_answer", { p_game: gid, p_idx: 0, p_choice: 0 }))), "nobody can answer after the reveal");
  expect((await H.c.rpc("huddle_advance", { p_game: gid })).data === "leaderboard", "then the leaderboard");
  expect((await H.c.rpc("huddle_advance", { p_game: gid })).data === "question", "then the next question");
  await P2.c.rpc("huddle_answer", { p_game: gid, p_idx: 1, p_choice: 1 });
  await P1.c.rpc("huddle_answer", { p_game: gid, p_idx: 1, p_choice: 1 });
  const s2 = Object.fromEntries(((await P1.c.from("huddle_players").select("nickname, score, streak").eq("game_id", gid)).data ?? []).map((p) => [p.nickname, p]));
  expect(s2.Ann.streak === 2 && s2.Ann.score - sc.Ann.score >= 1000, `a second correct answer in a row adds a streak bonus (+${s2.Ann.score - sc.Ann.score})`);
  expect((await H.c.rpc("huddle_advance", { p_game: gid })).data === "reveal" && (await H.c.rpc("huddle_advance", { p_game: gid })).data === "ended", "after the last reveal the game ends");
  expect(/game_not_found/.test(errOf(await O.c.rpc("huddle_join", { p_pin: pin, p_nick: "Late" }))), "nobody can join a finished game");
  await P1.c.removeChannel(ch);

  // a TV showing a game (supabase/migrations/20261203000000_huddle_screens.sql): run these once that migration is in the local stack
  if (process.env.HUDDLE_SCREENS) {
    const T = await guest(), H2 = await guest();
    const tvGame = (await H2.c.rpc("huddle_create", { p_title: "TV night", p_questions: Q })).data[0];
    const opened = await T.c.rpc("huddle_screen_open");
    const scr = opened.data?.[0];
    expect(!opened.error && /^[A-Z]{4}$/.test(scr?.code ?? ""), `a TV gets a 4-letter code (${scr?.code})`);
    expect(((await O.c.from("huddle_screens").select("id").eq("id", scr.id)).data ?? []).length === 0, "nobody else can read a TV's code");
    expect(((await T.c.from("huddle_games").select("id").eq("id", tvGame.id)).data ?? []).length === 0, "before pairing, the TV can't see the game");
    expect(/not_host/.test(errOf(await P1.c.rpc("huddle_screen_pair", { p_game: tvGame.id, p_code: scr.code }))), "only the game's host can put it on a TV");
    expect(/screen_not_found/.test(errOf(await H2.c.rpc("huddle_screen_pair", { p_game: tvGame.id, p_code: scr.code === "BBBB" ? "CCCC" : "BBBB" }))), "a wrong TV code is refused");
    expect(!(await H2.c.rpc("huddle_screen_pair", { p_game: tvGame.id, p_code: scr.code.toLowerCase(), p_cover: "HEB" })).error, "the host pairs the TV with its code (any capitals)");
    const mine = (await T.c.from("huddle_screens").select("game_id, cover").eq("id", scr.id).single()).data;
    expect(mine?.game_id === tvGame.id && mine.cover === "HEB", "the TV learns which game to show, and its cover");
    expect(((await H2.c.from("huddle_screens").select("id").eq("game_id", tvGame.id)).data ?? []).length === 1, "the host sees that a TV shows the game");
    expect(/screen_not_found/.test(errOf(await H.c.rpc("huddle_screen_pair", { p_game: (await H.c.rpc("huddle_create", { p_title: "Thief", p_questions: Q })).data[0].id, p_code: scr.code }))), "another host can't take over a TV that's showing a game");
    await H.c.rpc("huddle_end", { p_game: (await H.c.from("huddle_games").select("id").eq("title", "Thief").single()).data.id });
    expect((await P1.c.rpc("huddle_join", { p_pin: tvGame.pin, p_nick: "Ann" })).data === tvGame.id, "a player joins the TV game");
    expect(((await T.c.from("huddle_players").select("nickname").eq("game_id", tvGame.id)).data ?? []).length === 1, "the TV sees the players");
    let tvHeard = 0;
    const tch = T.c.channel(`tv-${tvGame.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "huddle_games", filter: `id=eq.${tvGame.id}` }, () => { tvHeard++; });
    await T.c.realtime.setAuth();
    await new Promise((res) => tch.subscribe((s) => { if (s === "SUBSCRIBED") res(); }));
    await sleep(1200);
    expect(/not_host/.test(errOf(await T.c.rpc("huddle_advance", { p_game: tvGame.id }))), "the TV can't move the game on");
    await H2.c.rpc("huddle_advance", { p_game: tvGame.id });
    for (let i = 0; i < 30 && !tvHeard; i++) await sleep(150);
    expect(tvHeard > 0, "the TV gets the open question live");
    const tg = (await T.c.from("huddle_games").select("state, current, reveal").eq("id", tvGame.id).single()).data;
    expect(tg?.state === "question" && tg.current?.text === Q[0].text && !("answer" in tg.current) && tg.reveal === null, "the TV gets the question without its answer");
    expect(((await T.c.from("huddle_questions").select("data").eq("game_id", tvGame.id)).data ?? []).length === 0, "the TV can never read the answer key");
    expect(/not_in_game/.test(errOf(await T.c.rpc("huddle_answer", { p_game: tvGame.id, p_idx: 0, p_choice: 0 }))), "the TV can't answer");
    await P1.c.rpc("huddle_answer", { p_game: tvGame.id, p_idx: 0, p_choice: 0 });
    expect(((await T.c.from("huddle_answers").select("choice").eq("game_id", tvGame.id)).data ?? []).length === 0, "the TV can't see anyone's answers");
    expect((await T.c.rpc("huddle_screen_answered", { p_game: tvGame.id })).data === 1, "the TV gets how many have answered (only the number)");
    expect(/not_in_game/.test(errOf(await O.c.rpc("huddle_screen_answered", { p_game: tvGame.id }))), "someone else can't");
    expect((await H2.c.rpc("huddle_screen_answered", { p_game: tvGame.id })).data === 1, "the host can too");
    expect(((await T.c.from("huddle_players").select("user_id").eq("game_id", tvGame.id)).data ?? []).every((p) => p.user_id !== T.id), "the TV isn't a player");
    await H2.c.rpc("huddle_advance", { p_game: tvGame.id });
    expect((await T.c.from("huddle_games").select("reveal").eq("id", tvGame.id).single()).data?.reveal?.answer === 0, "after the reveal the TV shows the answer");
    await T.c.removeChannel(tch);
    // Play again: the TV follows the host to the new game
    const next = (await H2.c.rpc("huddle_create", { p_title: "TV night 2", p_questions: Q })).data[0];
    expect(/not_host/.test(errOf(await P1.c.rpc("huddle_screen_follow", { p_from: tvGame.id, p_to: next.id }))), "only the host can move the TV to another game");
    expect((await H2.c.rpc("huddle_screen_follow", { p_from: tvGame.id, p_to: next.id })).data === 1, "Play again moves the TV to the new game");
    expect(((await T.c.from("huddle_games").select("id").eq("id", tvGame.id)).data ?? []).length === 0 && ((await T.c.from("huddle_games").select("id").eq("id", next.id)).data ?? []).length === 1, "…so it sees the new game and no longer the old one");
    // taking it off the TV
    expect(/not_host/.test(errOf(await T.c.rpc("huddle_screen_unpair", { p_game: next.id }))), "only the host can take the game off the TV");
    await H2.c.rpc("huddle_screen_unpair", { p_game: next.id });
    expect(((await T.c.from("huddle_games").select("id").eq("id", next.id)).data ?? []).length === 0, "after Show it here instead, the TV loses access");
    const back = (await T.c.from("huddle_screens").select("game_id, code").eq("id", scr.id).single()).data;
    expect(back?.game_id === null && back.code === scr.code, "the TV shows its code again, ready to pair");
    const again = (await T.c.rpc("huddle_screen_open")).data?.[0];
    expect(again && again.id !== scr.id && ((await T.c.from("huddle_screens").select("id")).data ?? []).length === 1, "asking for a new code replaces the TV's old one");
    await H2.c.rpc("huddle_end", { p_game: tvGame.id }); await H2.c.rpc("huddle_end", { p_game: next.id });
    expect(/game_over/.test(errOf(await H2.c.rpc("huddle_screen_pair", { p_game: next.id, p_code: again.code }))), "a finished game can't go on a TV");
  }

  // time limit: a 5-second question
  const quick = (await H.c.rpc("huddle_create", { p_title: "Quick", p_questions: [{ ...Q[0], time: 5 }] })).data[0];
  await P1.c.rpc("huddle_join", { p_pin: quick.pin, p_nick: "Ann" });
  await H.c.rpc("huddle_advance", { p_game: quick.id });
  await sleep(7000);
  expect(/too_late/.test(errOf(await P1.c.rpc("huddle_answer", { p_game: quick.id, p_idx: 0, p_choice: 0 }))), "an answer after the time limit is refused");

  // removing a player, ending, and the game limit
  await H.c.rpc("huddle_remove_player", { p_game: quick.id, p_user: P1.id });
  expect(((await P1.c.from("huddle_games").select("id").eq("id", quick.id)).data ?? []).length === 0, "a removed player loses access");
  expect(/not_host/.test(errOf(await P2.c.rpc("huddle_end", { p_game: quick.id }))), "only the host can end a game");
  await H.c.rpc("huddle_create", { p_title: "Two", p_questions: Q });
  await H.c.rpc("huddle_create", { p_title: "Three", p_questions: Q });
  expect(/too_many_games/.test(errOf(await H.c.rpc("huddle_create", { p_title: "Four", p_questions: Q }))), "one host can run at most 3 games at once");
  await H.c.rpc("huddle_end", { p_game: quick.id });
  expect(!(await H.c.rpc("huddle_create", { p_title: "Four", p_questions: Q })).error, "ending one frees a place");
} catch (e) {
  bad(`unexpected: ${e.message}`);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id);
  console.log(`  (removed ${made.length} guest accounts)`);
}
console.log(failed ? `${failed} check(s) FAILED` : "All Huddle checks passed (local Supabase).");
process.exit(failed ? 1 : 0);
