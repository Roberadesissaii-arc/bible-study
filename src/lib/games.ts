// Practice & Review → Games: three solo games built only from the app's own material.
//   Who am I?      clues from a People profile, revealed one at a time; pick the face (fewer clues, more points)
//   Verse Builder  a well-known verse cut into tiles; tap them back into order (the text comes from the installed edition)
//   Books in Order five books from one stretch of the Bible; tap them in canonical order
//   Which Book?    a well-known verse; pick the book it comes from (four covers)
//   Which first?   two events from one of the timelines; tap the one the Bible tells first
// Rounds are chosen from a seed, so a game can be replayed and tested; best scores stay on this device. Each play gets a
// new seed, and what was dealt lately is remembered on this device (`seen`), so the next game deals other people, verses
// and events first and comes back to the old ones last.
import { CHARACTERS, type Character } from "@/content/characters";
import { PROFILES } from "@/content/profiles";
import { SECTIONS } from "@/content/sections";
import { GAME_VERSES } from "@/content/game-verses";
import { RIDDLES, RIDDLE_GROUPS, type EmojiRiddle, type RiddleKind } from "@/content/emoji-riddles";
import { TIMELINES, type TLEntry } from "@/content/timelines";
import { shuffled } from "@/content/practice";
import { BOOKS, getBook, parseRef, type Book, type Ref } from "./refs";
import { createStore } from "./store";

export const GAME_IDS = ["who", "verse", "books", "which", "first", "emoji", "board"] as const; // "board": src/lib/board.ts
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
export function whoRounds(seed: string, n = WHO_ROUNDS, avoid: string[] = []): WhoRound[] {
  return fresh(WHO_PEOPLE, `who:${seed}`, (c) => c.id, avoid).slice(0, n).map((person, i) => {
    const others = shuffled(WHO_PEOPLE.filter((x) => x.id !== person.id && x.testament === person.testament && x.name !== person.name), `${seed}:${i}`).slice(0, 3);
    return { person, clues: cluesFor(person), options: shuffled([person, ...others], `${seed}:o${i}`) };
  });
}

/* ── Verse Builder ── */
export const VERSE_ROUNDS = 5;
/** short, well-known passages (one or two verses) from across the Bible */
export const VERSE_POOL: Ref[] = GAME_VERSES.filter((r) => (r.v2 ?? r.v1 ?? 0) - (r.v1 ?? 0) <= 1);
export const verseKey = (r: Ref) => `${r.book} ${r.ch}:${r.v1 ?? ""}`;
export const verseRounds = (seed: string, n = VERSE_ROUNDS, avoid: string[] = []): Ref[] => fresh(VERSE_POOL, `verse:${seed}`, verseKey, avoid).slice(0, n);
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
/** `span`: the part of the Bible the round is built around; `parts`: the parts its five books really come from, in order */
export interface BookRound { books: Book[]; shown: Book[]; span: string; parts: string[] }
const BOOK_SECTIONS = SECTIONS.filter((x) => getBook(x.to)!.order - getBook(x.from)!.order >= 3);
/** each round: five books from one or two neighbouring sections, shown mixed up; a different part of the Bible each round */
export function bookRounds(seed: string, n = BOOK_ROUNDS, avoid: string[] = []): BookRound[] {
  const order = fresh(BOOK_SECTIONS, `books:${seed}`, (s) => s.name, avoid);
  return Array.from({ length: n }, (_, i) => {
    const s = order[i % order.length];
    const from = getBook(s.from)!.order, to = getBook(s.to)!.order;
    const window = BOOKS.slice(Math.max(0, from - 2), Math.min(BOOKS.length, to + 1));
    const books = shuffled(window, `${seed}:pick${i}`).slice(0, 5).sort((a, b) => a.order - b.order);
    const parts = [...new Set(books.map(sectionOf))];
    return { books, shown: shuffled(books, `${seed}:show${i}`), span: s.name, parts };
  });
}
export const sectionOf = (b: Book) => SECTIONS.find((s) => b.order >= getBook(s.from)!.order && b.order <= getBook(s.to)!.order)?.name ?? "";
export const bookPoints = (mistakes: number) => Math.max(100, 500 - mistakes * 100);

/* ── Which Book? ── */
export const WHICH_ROUNDS = 6;
export interface WhichRound { ref: Ref; book: Book; options: Book[] }
/** six verses from six different books, each with three other books of the same testament */
export function whichRounds(seed: string, n = WHICH_ROUNDS, avoid: string[] = []): WhichRound[] {
  const books = new Set<string>(), refs: Ref[] = [];
  for (const r of fresh(GAME_VERSES, `which:${seed}`, verseKey, avoid)) if (refs.length < n && !books.has(r.book)) { books.add(r.book); refs.push(r); }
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
export function firstRounds(seed: string, n = FIRST_ROUNDS, avoid: string[] = []): FirstRound[] {
  const pairs = FIRST_TIMELINES.flatMap((t) => t.entries.flatMap((a, i) => t.entries.slice(i + 2).map((b) => ({ t, a, b }))));
  const used = new Set<string>(), out: FirstRound[] = [];
  // pairs whose events were both dealt lately go to the back, so a new game starts with events not seen for a while
  const age = new Map(avoid.map((k, i) => [k, i + 1]));
  const stale = (p: { a: TLEntry; b: TLEntry }) => Math.max(age.get(p.a.who) ?? 0, age.get(p.b.who) ?? 0);
  const ordered = shuffled(pairs, `first:${seed}`).map((p, i) => ({ p, i, s: stale(p) })).sort((x, y) => x.s - y.s || x.i - y.i).map((x) => x.p);
  for (const { t, a, b } of ordered) {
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

/* ── Emoji Riddles ── */
export const EMOJI_ROUNDS = 8;
export const EMOJI_POINTS = 300, EMOJI_CLUE_COST = 100;
export interface EmojiRound { riddle: EmojiRiddle; answer: string; options: string[] }
const KINDS: RiddleKind[] = ["person", "book", "place", "story"];
export const riddleAnswer = (r: EmojiRiddle) => (r.book ? getBook(r.book)!.name : r.answer);
const emojiSegmenter = typeof Intl !== "undefined" && "Segmenter" in Intl
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : undefined;
/** Joined emoji, variation selectors and keycaps belong on the same tile. */
export const emojiTiles = (text: string): string[] => (emojiSegmenter
  ? Array.from(emojiSegmenter.segment(text), ({ segment }) => segment)
  : text.match(/[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?(?:\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}\uFE0F?(?:\p{Emoji_Modifier})?)*|\p{Regional_Indicator}{2}|\S/gu) ?? []
).filter((tile) => tile.trim());
const riddleGlyphs = new Map(RIDDLES.map((r) => [r.id, new Set(emojiTiles(r.emoji).map((g) => g.replace(/\uFE0F/g, "")))]));
const groupsByKind = {
  person: RIDDLE_GROUPS.person.map((row) => row.split(" ")),
  book: RIDDLE_GROUPS.book.map((row) => row.split(" ")),
  place: RIDDLE_GROUPS.place.map((row) => row.split(" ")),
  story: RIDDLE_GROUPS.story.map((row) => row.split(" ")),
};

/** Keep the choices close in subject before falling back to shared symbols or the surrounding passages. */
export function emojiOptions(riddle: EmojiRiddle, seed: string): string[] {
  const book = getBook(riddle.book ?? riddleRefBook(riddle));
  const key = riddle.book ?? riddle.id.slice(2);
  const groups = groupsByKind[riddle.kind].filter((row) => row.includes(key));
  const overlap = (id: string) => groups.filter((row) => row.includes(id)).length;
  const sameTestament = (other?: Book) => Number(other?.testament === book?.testament);
  const scoreBooks = (other: Book) => 100 * overlap(other.id) + 20 * Number(!!book && sectionOf(other) === sectionOf(book)) + sameTestament(other);
  const glyphs = riddleGlyphs.get(riddle.id) ?? new Set();
  const scoreRiddles = (other: EmojiRiddle) => {
    const otherBook = getBook(riddleRefBook(other));
    const shared = [...(riddleGlyphs.get(other.id) ?? [])].filter((g) => glyphs.has(g)).length;
    return 100 * overlap(other.id.slice(2)) + 10 * sameTestament(otherBook) + 2 * shared + Number(otherBook?.id === book?.id);
  };
  const pool = riddle.kind === "book"
    ? BOOKS.filter((b) => b.id !== riddle.book).map((b) => ({ label: b.name, score: scoreBooks(b) }))
    : RIDDLES.filter((x) => x.kind === riddle.kind && x.id !== riddle.id)
      .map((x) => ({ label: riddleAnswer(x), score: scoreRiddles(x) }));
  const wrong = shuffled(pool, `${seed}:ties`).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.label);
  const options = shuffled(wrong, `${seed}:wrong`);
  let hash = 2166136261;
  for (const ch of `${seed}:slot`) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  options.splice(hash >>> 30, 0, riddleAnswer(riddle));
  return options;
}

/** Eight riddles, two of each kind (people, books, places, stories), mixed. */
export function emojiRounds(seed: string, n = EMOJI_ROUNDS, avoid: string[] = []): EmojiRound[] {
  const per = Math.ceil(n / KINDS.length);
  const picked = KINDS.flatMap((k) => fresh(RIDDLES.filter((r) => r.kind === k), `emoji:${seed}:${k}`, (r) => r.id, avoid).slice(0, per));
  return shuffled(picked, `emoji:${seed}:mix`).slice(0, n).map((riddle, i) => ({
    riddle,
    answer: riddleAnswer(riddle),
    options: emojiOptions(riddle, `${seed}:emoji:${i}`),
  }));
}
/** a riddle's testament: its book's, or the book of its passage */
export function riddleTestament(r: EmojiRiddle): "OT" | "NT" | undefined {
  return getBook(r.book ?? riddleRefBook(r))?.testament as "OT" | "NT" | undefined;
}
const refBooks = new Map<string, string>();
function riddleRefBook(r: EmojiRiddle): string {
  if (!refBooks.has(r.id)) { const p = parseRef(r.ref); refBooks.set(r.id, p.ok ? p.ref.book : ""); }
  return refBooks.get(r.id)!;
}
export const emojiPoints = (clue: boolean) => EMOJI_POINTS - (clue ? EMOJI_CLUE_COST : 0);

/* ── what was dealt lately (this device) ── */
/** `items` shuffled, with anything in `avoid` (oldest first) moved to the back: unseen first, then the longest-unseen */
export function fresh<T>(items: readonly T[], seed: string, key: (x: T) => string, avoid: string[] = []): T[] {
  const s = shuffled([...items], seed);
  if (!avoid.length) return s;
  const age = new Map(avoid.map((k, i) => [k, i + 1]));
  return s.map((x, i) => ({ x, i, a: age.get(key(x)) ?? 0 })).sort((p, q) => p.a - q.a || p.i - q.i).map((p) => p.x);
}
const SEEN_CAP = 150;
/** what a game dealt lately, oldest first */
export const seenOf = (id: GameId): string[] => [...(gamesStore.get().seen?.[id] ?? [])];
/** remembers what a game just dealt, so the next game starts with something else */
export function markSeen(id: GameId, keys: string[]) {
  if (!keys.length) return;
  gamesStore.set((s) => {
    const keep = (s.seen?.[id] ?? []).filter((k) => !keys.includes(k));
    return { ...s, seen: { ...s.seen, [id]: [...keep, ...keys].slice(-SEEN_CAP) } };
  });
}

/* ── best scores (this device) ── */
export interface GamesState { best: Partial<Record<GameId, number>>; plays: Partial<Record<GameId, number>>; seen?: Partial<Record<GameId, string[]>> }
export const gamesStore = createStore<GamesState>("games", () => ({ best: {}, plays: {} }), (raw) => ({ best: {}, plays: {}, ...(raw as Partial<GamesState>) }));
/** records a finished game; true when it is a new best */
export function recordGame(id: GameId, score: number): boolean {
  let best = false;
  gamesStore.set((s) => {
    best = score > (s.best[id] ?? 0);
    return { ...s, best: best ? { ...s.best, [id]: score } : s.best, plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 } };
  });
  return best;
}
export const newSeed = () => Math.random().toString(36).slice(2, 10);
