// Practice & Review → Games: three solo games built only from the app's own material.
//   Who am I?      clues from a People profile, revealed one at a time; pick the face (fewer clues, more points)
//   Verse Builder  a well-known verse cut into tiles; tap them back into order (the text comes from the installed edition)
//   Books in Order five books from one stretch of the Bible; tap them in canonical order
//   Which Book?    a well-known verse; pick the book it comes from (four covers)
//   Which first?   two events from one of the timelines; tap the one the Bible tells first
// Rounds are chosen from a seed, so a game can be replayed and tested; best scores stay on this device.
import { CHARACTERS, type Character } from "@/content/characters";
import { PROFILES } from "@/content/profiles";
import { SECTIONS } from "@/content/sections";
import { DAILY } from "@/content/daily";
import { TIMELINES, type TLEntry } from "@/content/timelines";
import { shuffled } from "@/content/practice";
import { BOOKS, getBook, type Book, type Ref } from "./refs";
import { createStore } from "./store";

export const GAME_IDS = ["who", "verse", "books", "which", "first", "board"] as const; // "board": src/lib/board.ts
export type GameId = (typeof GAME_IDS)[number];

/* ── Who am I? ── */
export interface WhoRound { person: Character; clues: string[]; options: Character[] }
export const WHO_ROUNDS = 8;
/** points for a right answer after seeing n clues (1–4) */
export const whoPoints = (cluesSeen: number) => Math.max(100, 500 - cluesSeen * 100);

/** the words of a name worth hiding: not "the", "of" or a title like "King" (so "Israel's first king" stays readable) */
export const nameWords = (name: string) => name.split(/[\s,]+/).filter((w) => w.length > 2 && !/^(the|of|and|king|queen)$/i.test(w));
/** hide the person's own name inside a clue ("son of Jesse" stays; "David" doesn't) */
export function maskName(text: string, name: string): string {
  const parts = nameWords(name);
  return parts.reduce((t, w) => t.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "—"), text);
}
/** four clues, vaguest first: when and where, two moments, family, then the title they're known by */
export function cluesFor(c: Character): string[] {
  const p = PROFILES[c.id];
  if (!p) return [];
  const moments = p.life.length > 3 ? p.life.slice(1, 3) : p.life.slice(0, 2);
  // labels with the authored text as written (its own capitals: "Moabite", "Haman's"), no full stop after a quote or "?"
  const end = (t: string) => t.replace(/[.\s]+$/, "") + (/[?!”"]$/.test(t.trim()) ? "" : ".");
  return [
    `When: ${end(p.era)} Where: ${end(p.places)}`,
    `In my story: ${end(moments.map((m) => m.what.replace(/[.\s]+$/, "")).join(" · "))}`,
    `My family: ${end(p.family)}`,
    `People know me as: ${end(c.title)}`,
  ].map((t) => maskName(t, c.name));
}
export const WHO_PEOPLE = CHARACTERS.filter((c) => PROFILES[c.id]);
export function whoRounds(seed: string, n = WHO_ROUNDS): WhoRound[] {
  return shuffled(WHO_PEOPLE, `who:${seed}`).slice(0, n).map((person, i) => {
    const others = shuffled(WHO_PEOPLE.filter((x) => x.id !== person.id && x.testament === person.testament && x.name !== person.name), `${seed}:${i}`).slice(0, 3);
    return { person, clues: cluesFor(person), options: shuffled([person, ...others], `${seed}:o${i}`) };
  });
}

/* ── Verse Builder ── */
export const VERSE_ROUNDS = 5;
/** short, well-known passages (one or two verses) from the daily list */
export const VERSE_POOL: Ref[] = DAILY.filter((r) => (r.v2 ?? r.v1 ?? 0) - (r.v1 ?? 0) <= 1);
export const verseRounds = (seed: string, n = VERSE_ROUNDS): Ref[] => shuffled(VERSE_POOL, `verse:${seed}`).slice(0, n);
/** the verse cut into at most `max` tiles of whole words, as even as possible */
export function tilesFor(text: string, max = 10): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const per = Math.max(1, Math.ceil(words.length / max));
  const out: string[] = [];
  for (let i = 0; i < words.length; i += per) out.push(words.slice(i, i + per).join(" "));
  return out;
}
/** a tile is right if its words are the next ones (two tiles may read the same, e.g. "the Lord") */
export const isNextTile = (tiles: string[], placed: number, tile: string) => tiles[placed] === tile;
export const versePoints = (tiles: number, mistakes: number) => Math.max(0, tiles * 50 - mistakes * 40);

/* ── Books in Order ── */
export const BOOK_ROUNDS = 6;
export interface BookRound { books: Book[]; shown: Book[]; span: string }
/** each round: five books from one or two neighbouring sections, shown mixed up */
export function bookRounds(seed: string, n = BOOK_ROUNDS): BookRound[] {
  return Array.from({ length: n }, (_, i) => {
    const s = shuffled(SECTIONS.filter((x) => getBook(x.to)!.order - getBook(x.from)!.order >= 3), `books:${seed}:${i}`)[0];
    const from = getBook(s.from)!.order, to = getBook(s.to)!.order;
    const window = BOOKS.slice(Math.max(0, from - 2), Math.min(BOOKS.length, to + 1));
    const books = shuffled(window, `${seed}:pick${i}`).slice(0, 5).sort((a, b) => a.order - b.order);
    return { books, shown: shuffled(books, `${seed}:show${i}`), span: s.name };
  });
}
export const sectionOf = (b: Book) => SECTIONS.find((s) => b.order >= getBook(s.from)!.order && b.order <= getBook(s.to)!.order)?.name ?? "";
export const bookPoints = (mistakes: number) => Math.max(100, 500 - mistakes * 100);

/* ── Which Book? ── */
export const WHICH_ROUNDS = 6;
export interface WhichRound { ref: Ref; book: Book; options: Book[] }
/** six verses from six different books, each with three other books of the same testament */
export function whichRounds(seed: string, n = WHICH_ROUNDS): WhichRound[] {
  const books = new Set<string>(), refs: Ref[] = [];
  for (const r of shuffled(DAILY, `which:${seed}`)) if (refs.length < n && !books.has(r.book)) { books.add(r.book); refs.push(r); }
  return refs.map((ref, i) => {
    const book = getBook(ref.book)!;
    const others = shuffled(BOOKS.filter((b) => b.id !== book.id && b.testament === book.testament), `${seed}:w${i}`).slice(0, 3);
    return { ref, book, options: shuffled([book, ...others], `${seed}:wo${i}`) };
  });
}
export const WHICH_POINTS = 300;

/* ── Which came first? ── */
export const FIRST_ROUNDS = 8;
export interface FirstRound { timeline: string; shown: [TLEntry, TLEntry]; first: TLEntry }
// Hebrews 11 follows the order of the chapter (Gideon before Samuel, David before Samuel), not the story, so it's left out
export const FIRST_TIMELINES = TIMELINES.filter((t) => t.id !== "heb11");
/** pairs of events at least two steps apart in one timeline; no event (or the same event in another timeline) twice in a game */
export function firstRounds(seed: string, n = FIRST_ROUNDS): FirstRound[] {
  const pairs = FIRST_TIMELINES.flatMap((t) => t.entries.flatMap((a, i) => t.entries.slice(i + 2).map((b) => ({ t, a, b }))));
  const used = new Set<string>(), out: FirstRound[] = [];
  for (const { t, a, b } of shuffled(pairs, `first:${seed}`)) {
    if (out.length >= n) break;
    if (used.has(a.who) || used.has(b.who)) continue;
    used.add(a.who); used.add(b.who);
    // a coin flip, not shuffled(): that never keeps the starting order, so two cards would always swap
    out.push({ timeline: t.title, first: a, shown: coin(`${seed}:f${out.length}`) ? [a, b] : [b, a] });
  }
  return out;
}
export const FIRST_POINTS = 200;
function coin(seed: string): boolean {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((Math.imul(h, 2246822519) >>> 16) & 1) === 1;
}

/* ── best scores (this device) ── */
export interface GamesState { best: Partial<Record<GameId, number>>; plays: Partial<Record<GameId, number>> }
export const gamesStore = createStore<GamesState>("games", () => ({ best: {}, plays: {} }), (raw) => ({ best: {}, plays: {}, ...(raw as Partial<GamesState>) }));
/** records a finished game; true when it is a new best */
export function recordGame(id: GameId, score: number): boolean {
  let best = false;
  gamesStore.set((s) => {
    best = score > (s.best[id] ?? 0);
    return { best: best ? { ...s.best, [id]: score } : s.best, plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 } };
  });
  return best;
}
export const newSeed = () => Math.random().toString(36).slice(2, 10);
