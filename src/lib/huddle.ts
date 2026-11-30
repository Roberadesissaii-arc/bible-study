// Huddle: a live Bible quiz on Supabase (supabase/migrations/20261130000000_huddle.sql).
// The host makes a game from a quiz set and moves it on; players join with the code and answer. The database keeps
// the answers and does the scoring; this module only asks it to, and keeps a live view of one game for the screen.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { QuizSet } from "@/content/quizzes";

export type GameState = "lobby" | "question" | "reveal" | "leaderboard" | "ended";
export interface Game {
  id: string; pin: string; host_id: string; title: string; state: GameState; q_index: number; q_count: number;
  current: { text: string; options: string[]; ref: string; time: number } | null;
  reveal: { answer: number; counts: number[]; answered: number } | null;
  started_at: string | null;
}
/** `avatar` is the face the player picked (a People portrait id); it exists once the avatar migration is applied */
export interface Player { user_id: string; nickname: string; score: number; streak: number; last_points: number; avatar?: string | null }
export interface MyAnswer { idx: number; choice: number; correct: boolean; points: number }

const db = () => { if (!supabase) throw new Error("no_cloud"); return supabase; };
const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export async function myId(): Promise<string | null> { return supabase ? (await supabase.auth.getUser()).data.user?.id ?? null : null; }
export async function hostGame(set: QuizSet): Promise<{ id: string; pin: string }> {
  const { data, error } = await db().rpc("huddle_create", { p_title: set.title.slice(0, 80), p_questions: set.questions.slice(0, 30).map((q) => ({ text: q.text, options: q.options, answer: q.answer, time: q.time, ref: q.ref })) });
  fail(error);
  return (data as { id: string; pin: string }[])[0];
}
/** joins with an optional face; where the database doesn't have faces yet (PGRST202: no such function), it joins without one */
export async function joinGame(pin: string, nickname: string, avatar?: string | null): Promise<{ id: string; faceSaved: boolean }> {
  const args = { p_pin: pin.replace(/\D/g, ""), p_nick: nickname };
  let { data, error } = await db().rpc("huddle_join", avatar ? { ...args, p_avatar: avatar } : args);
  let faceSaved = !!avatar;
  if (error && avatar && error.code === "PGRST202") { ({ data, error } = await db().rpc("huddle_join", args)); faceSaved = false; }
  fail(error);
  return { id: data as string, faceSaved };
}
/** games this person is hosting that haven't ended (idle games end after 6 hours), newest first */
export interface Hosting { id: string; pin: string; title: string; state: GameState; q_index: number; q_count: number }
export async function myHostedGames(): Promise<Hosting[]> {
  const uid = await myId();
  if (!uid) return [];
  const since = new Date(Date.now() - 6 * 3600_000).toISOString();
  const { data } = await db().from("huddle_games").select("id, pin, title, state, q_index, q_count").eq("host_id", uid).neq("state", "ended").gt("updated_at", since).order("updated_at", { ascending: false });
  return (data ?? []) as Hosting[];
}
export async function advance(id: string): Promise<GameState> { const { data, error } = await db().rpc("huddle_advance", { p_game: id }); fail(error); return data as GameState; }
export async function endGame(id: string) { fail((await db().rpc("huddle_end", { p_game: id })).error); }
export async function removePlayer(id: string, user: string) { fail((await db().rpc("huddle_remove_player", { p_game: id, p_user: user })).error); }
export async function answer(id: string, idx: number, choice: number) { fail((await db().rpc("huddle_answer", { p_game: id, p_idx: idx, p_choice: choice })).error); }

/* ── a TV (second screen) showing a game: supabase/migrations/20261203000000_huddle_screens.sql ──
   The TV opens /tv and gets a 4-letter code; the host types it on their phone, which then becomes the remote. A paired
   TV reads the game and the players (never the answer key) and asks the database only how many have answered. */
export interface Screen { id: string; code: string; game_id: string | null; host_id: string | null; cover: string | null; created_at: string }
export async function openScreen(): Promise<{ id: string; code: string }> {
  const { data, error } = await db().rpc("huddle_screen_open");
  fail(error);
  return (data as { id: string; code: string }[])[0];
}
export async function pairScreen(game: string, code: string, cover?: string | null) { fail((await db().rpc("huddle_screen_pair", { p_game: game, p_code: code, p_cover: cover ?? null })).error); }
export async function unpairScreens(game: string) { fail((await db().rpc("huddle_screen_unpair", { p_game: game })).error); }
/** after Play again: the TVs showing the old game show the new one (fine where TVs aren't set up) */
export async function followScreens(from: string, to: string) { await db().rpc("huddle_screen_follow", { p_from: from, p_to: to }); }

/** the TV's own screen row, live; `renew` asks for a fresh code */
export function useMyScreen(): { screen: Screen | null; error: string | null; renew: () => void } {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!supabase) { setError("no_cloud"); return; }
    const c = supabase;
    let live = true, sid: string | null = null, ch: ReturnType<typeof c.channel> | null = null;
    const load = async () => {
      if (!sid) return;
      const { data, error: e } = await c.from("huddle_screens").select("id, code, game_id, host_id, cover, created_at").eq("id", sid).maybeSingle();
      if (!live || e) return;
      if (!data) { setRound((r) => r + 1); return; } // tidied away (a very old screen): start again
      setScreen(data as Screen);
    };
    void (async () => {
      // wait for the guest sign-in that every visit starts with
      let uid: string | null = null;
      for (let i = 0; i < 60 && live && !uid; i++) { uid = (await c.auth.getUser()).data.user?.id ?? null; if (!uid) await new Promise((r) => setTimeout(r, 500)); }
      if (!live) return;
      if (!uid) { setError("sign_in_required"); return; }
      try { sid = (await openScreen()).id; } catch (e) { if (live) setError((e as Error).message); return; }
      if (!live) return;
      setError(null);
      await c.realtime.setAuth();
      ch = c.channel(`huddle-screen-${sid}`).on("postgres_changes", { event: "*", schema: "public", table: "huddle_screens", filter: `id=eq.${sid}` }, () => { void load(); });
      ch.subscribe((s) => { if (s === "SUBSCRIBED") void load(); });
      void load();
    })();
    const t = window.setInterval(() => { void load(); }, 3000);
    return () => { live = false; window.clearInterval(t); if (ch) void c.removeChannel(ch); };
  }, [round]);
  // an unpaired code lasts 30 minutes: ask for a new one before then
  useEffect(() => {
    if (!screen || screen.game_id) return;
    const age = Date.now() - new Date(screen.created_at).getTime();
    const t = window.setTimeout(() => setRound((r) => r + 1), Math.max(5000, 25 * 60_000 - age));
    return () => window.clearTimeout(t);
  }, [screen]);
  return { screen, error, renew: () => { setScreen(null); setRound((r) => r + 1); } };
}

/** the host: how many TVs show this game (0 where TVs aren't set up) */
export function useGameScreens(gameId: string): { count: number; reload: () => void } {
  const [count, setCount] = useState(0);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    const c = supabase;
    let live = true, t = 0;
    const load = async () => {
      const { count: n, error } = await c.from("huddle_screens").select("id", { count: "exact", head: true }).eq("game_id", gameId);
      if (!live) return;
      setCount(error ? 0 : n ?? 0);
      // the database doesn't have TV screens yet (the migration isn't applied): stop asking
      if (error && (error.code === "PGRST205" || error.code === "42P01" || /schema cache|does not exist/i.test(error.message))) window.clearInterval(t);
    };
    void load();
    t = window.setInterval(() => { void load(); }, 5000);
    return () => { live = false; window.clearInterval(t); };
  }, [gameId, round]);
  return { count, reload: () => setRound((r) => r + 1) };
}

/** words for the database's errors */
export const huddleError = (m: string) =>
  /game_not_found/.test(m) ? "No game with that code is open. Check the code, or ask the host if the game has finished." :
  /nickname_taken/.test(m) ? "Someone in this game already has that name — pick another." :
  /bad_nickname/.test(m) ? "Choose a name of up to 24 characters." :
  /game_full/.test(m) ? "This game is full (100 players)." :
  /too_late/.test(m) ? "Time was up for that one." :
  /already_answered/.test(m) ? "You’ve already answered this one." :
  /question_closed/.test(m) ? "That question has closed." :
  /too_many_games/.test(m) ? "You’re already hosting 3 games — resume or end one from the list above." :
  /not_host/.test(m) ? "Only the host can do that." :
  /screen_not_found/.test(m) ? "No TV is showing that code. Check the 4 letters on the TV (a code lasts 30 minutes)." :
  /game_over/.test(m) ? "This game has finished." :
  /no_cloud/.test(m) ?"Huddle needs the cloud, which isn’t set up on this site." :
  /Could not find the (function|table)|schema cache|does not exist/i.test(m) ? "Huddle isn’t set up on this site’s database yet — its database update still needs to be applied." :
  /sign_in_required/.test(m) ? "Still connecting — try again in a moment." :
  /Failed to fetch|NetworkError/i.test(m) ? "Couldn’t reach the server. Check your connection." :
  "Something went wrong. Please try again.";

/** One game, live: the game row, the players (by score) and, for the host, how many have answered the open question.
 *  A TV (`screen`) can't see the answers, so it asks the database for the count, and checks more often. */
export function useGame(id: string | null, screen = false): { game: Game | null; players: Player[]; answered: number; mine: MyAnswer[]; me: string | null; gone: boolean } {
  const [game, setGame] = useState<Game | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  // how many answered, and for which question (a count must never carry over to the next question)
  const [answered, setAnswered] = useState<{ idx: number; n: number }>({ idx: -1, n: 0 });
  const [mine, setMine] = useState<MyAnswer[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!id || !supabase) return;
    const c = supabase;
    let live = true, uid: string | null = null;
    const loadGame = async () => {
      const { data } = await c.from("huddle_games").select("id, pin, host_id, title, state, q_index, q_count, current, reveal, started_at").eq("id", id).maybeSingle();
      if (!live) return;
      if (!data) { setGone(true); return; }
      setGame(data as Game);
      const g = data as Game;
      if (g.host_id === uid && g.q_index >= 0) {
        const { count } = await c.from("huddle_answers").select("user_id", { count: "exact", head: true }).eq("game_id", id).eq("idx", g.q_index);
        if (live) setAnswered({ idx: g.q_index, n: count ?? 0 });
      } else if (screen && g.state === "question") {
        const { data: n } = await c.rpc("huddle_screen_answered", { p_game: id });
        if (live && typeof n === "number") setAnswered({ idx: g.q_index, n });
      }
    };
    const loadPlayers = async () => {
      const { data } = await c.from("huddle_players").select("*").eq("game_id", id).order("score", { ascending: false }).order("joined_at");
      if (live) setPlayers((data ?? []) as Player[]);
    };
    const loadMine = async () => {
      if (!uid || screen) return; // a TV has no answers of its own (and never asks for any)
      const { data } = await c.from("huddle_answers").select("idx, choice, correct, points").eq("game_id", id).eq("user_id", uid);
      if (live) setMine((data ?? []) as MyAnswer[]);
    };
    const ch = c.channel(`huddle-${id}-${Math.random().toString(36).slice(2, 7)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "huddle_games", filter: `id=eq.${id}` }, (p) => { if (p.eventType === "DELETE") setGone(true); else { void loadGame(); void loadMine(); } })
      .on("postgres_changes", { event: "*", schema: "public", table: "huddle_players", filter: `game_id=eq.${id}` }, () => { void loadPlayers(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "huddle_answers", filter: `game_id=eq.${id}` }, () => { void loadGame(); void loadMine(); });
    void (async () => {
      uid = (await c.auth.getUser()).data.user?.id ?? null;
      if (!live) return;
      setMe(uid);
      await c.realtime.setAuth();
      ch.subscribe((s) => { if (s === "SUBSCRIBED") { void loadGame(); void loadPlayers(); void loadMine(); } });
      void loadGame(); void loadPlayers(); void loadMine();
    })();
    // a safety net: if a live message is ever missed, the screen catches up within a few seconds
    const t = window.setInterval(() => { void loadGame(); void loadPlayers(); }, screen ? 1500 : 4000);
    return () => { live = false; window.clearInterval(t); void c.removeChannel(ch); };
  }, [id, screen]);
  return { game, players, answered: game && answered.idx === game.q_index ? answered.n : 0, mine, me, gone };
}

/** seconds left on the open question, counted from when this screen first saw it. A new question starts at its full
 *  time on the very first render (never at the previous question's 0), so nothing can close it early. */
export function useCountdown(key: string | null, seconds: number): number {
  const [clock, setClock] = useState<{ key: string | null; end: number; now: number }>({ key: null, end: 0, now: 0 });
  const fresh = key !== clock.key;
  if (fresh) { const start = Date.now(); setClock({ key, end: start + seconds * 1000, now: start }); }
  useEffect(() => {
    if (!key) return;
    const t = window.setInterval(() => setClock((c) => (c.key === key ? { ...c, now: Date.now() } : c)), 200);
    return () => window.clearInterval(t);
  }, [key]);
  if (!key || fresh) return seconds;
  return Math.max(0, Math.ceil((clock.end - clock.now) / 1000));
}
