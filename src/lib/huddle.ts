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
  /no_cloud/.test(m) ? "Huddle needs the cloud, which isn’t set up on this site." :
  /Could not find the (function|table)|schema cache|does not exist/i.test(m) ? "Huddle isn’t set up on this site’s database yet — its database update still needs to be applied." :
  /sign_in_required/.test(m) ? "Still connecting — try again in a moment." :
  /Failed to fetch|NetworkError/i.test(m) ? "Couldn’t reach the server. Check your connection." :
  "Something went wrong. Please try again.";

/** One game, live: the game row, the players (by score) and, for the host, how many have answered the open question. */
export function useGame(id: string | null): { game: Game | null; players: Player[]; answered: number; mine: MyAnswer[]; me: string | null; gone: boolean } {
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
      }
    };
    const loadPlayers = async () => {
      const { data } = await c.from("huddle_players").select("*").eq("game_id", id).order("score", { ascending: false }).order("joined_at");
      if (live) setPlayers((data ?? []) as Player[]);
    };
    const loadMine = async () => {
      if (!uid) return;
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
    const t = window.setInterval(() => { void loadGame(); void loadPlayers(); }, 4000);
    return () => { live = false; window.clearInterval(t); void c.removeChannel(ch); };
  }, [id]);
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
