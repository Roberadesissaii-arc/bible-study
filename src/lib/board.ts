// Practice & Review → Games → Bible Board: five categories, five questions each, worth 100 to 500. Pick a square,
// answer it, and the points go to whoever's turn it is (1 to 4 players on one screen).
//   • a ready-made board is dealt fresh from the app's own material every time (people, verses, timelines, books,
//     the practice questions), harder as the value goes up;
//   • the Study Guide can write a board on any topic (create_board), saved on this device;
//   • any board can be shared as a link that carries the whole board (packed into the address after #, so it never
//     reaches a server); whoever opens it can play it and add it to their boards.
import { GAME_VERSES } from "@/content/game-verses";
import { GRADED, shuffled } from "@/content/practice";
import { SECTIONS } from "@/content/sections";
import { BOOKS, formatRef, getBook, parseRef, type Book } from "./refs";
import { cluesFor, FIRST_TIMELINES, WHO_PEOPLE } from "./games";
import { createStore } from "./store";

export interface BoardQ { q: string; options: string[]; answer: number; ref?: string; /** a passage whose text is shown with the question */ quote?: string }
export interface BoardCat { name: string; qs: BoardQ[] }
export interface Board { id: string; title: string; cats: BoardCat[]; byGuide?: boolean; shared?: boolean; createdAt: number }
export const BOARD_VALUES = [100, 200, 300, 400, 500];
export const BOARD_CATS = 5;

/** a seeded coin; `shuffled()` never keeps the starting order, so it can't decide two options fairly */
function coin(seed: string): boolean {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((Math.imul(h, 2246822519) >>> 16) & 1) === 1;
}
/** options in a seeded order, with the right one's new position */
function mix(right: string, wrong: string[], seed: string): { options: string[]; answer: number } {
  const options = wrong.length === 1 ? (coin(seed) ? [right, wrong[0]] : [wrong[0], right]) : shuffled([right, ...wrong], seed);
  return { options, answer: options.indexOf(right) };
}
const sectionIndex = (b: Book) => SECTIONS.findIndex((s) => b.order >= getBook(s.from)!.order && b.order <= getBook(s.to)!.order);

/* ── the ready-made board ── */
// Who am I? the clue gets vaguer as the value rises: the title they're known by, their story, family, when and where
const WHO_CLUE = [3, 1, 2, 0, 0];
function whoCat(seed: string): BoardCat {
  const people = shuffled(WHO_PEOPLE, `bw:${seed}`).slice(0, 5);
  return { name: "Who am I?", qs: people.map((p, i) => {
    const others = shuffled(WHO_PEOPLE.filter((x) => x.id !== p.id && x.testament === p.testament && x.name !== p.name), `${seed}:bwo${i}`).slice(0, 3).map((x) => x.name);
    const clues = cluesFor(p);
    return { q: clues[WHO_CLUE[i]] ?? clues[0], ...mix(p.name, others, `${seed}:bwm${i}`), ref: formatRef(p.keyRefs[0].ref) };
  }) };
}
// Which book? the other books come from further away at 100 and from the same part of the Bible at 500
function whichCat(seed: string): BoardCat {
  const seen = new Set<string>(), refs = shuffled(GAME_VERSES, `bb:${seed}`).filter((r) => !seen.has(r.book) && seen.add(r.book)).slice(0, 5);
  return { name: "Which book?", qs: refs.map((r, i) => {
    const book = getBook(r.book)!, sec = sectionIndex(book);
    const pool = BOOKS.filter((b) => b.id !== book.id && (i === 0 ? b.testament !== book.testament : i <= 2 ? b.testament === book.testament : Math.abs(sectionIndex(b) - sec) <= (i === 3 ? 1 : 0)));
    const wrong = shuffled(pool.length >= 3 ? pool : BOOKS.filter((b) => b.id !== book.id && b.testament === book.testament), `${seed}:bbo${i}`).slice(0, 3).map((b) => b.name);
    return { q: "Which book is this verse from?", quote: formatRef(r), ...mix(book.name, wrong, `${seed}:bbm${i}`), ref: formatRef(r) };
  }) };
}
// Which came first? far apart in the story at 100, close together at 500
const FIRST_GAP = [8, 6, 4, 3, 2];
function firstCat(seed: string): BoardCat {
  const used = new Set<string>();
  const qs = FIRST_GAP.map((gap, i) => {
    const pairs = FIRST_TIMELINES.flatMap((t) => t.entries.flatMap((a, k) => t.entries.slice(k + gap, k + gap + (i === 4 ? 1 : 3)).map((b) => ({ a, b }))));
    const pick = shuffled(pairs, `${seed}:bf${i}`).find(({ a, b }) => !used.has(a.who) && !used.has(b.who)) ?? pairs[0];
    used.add(pick.a.who); used.add(pick.b.who);
    return { q: "Which comes first in the Bible’s story?", ...mix(pick.a.who, [pick.b.who], `${seed}:bfm${i}`), ref: formatRef(pick.a.ref) };
  });
  return { name: "Which came first?", qs };
}
// Books of the Bible: which book comes next, from the best-known parts (100) to the minor prophets and short letters (500)
const NEXT_FROM = [["GEN", "EXO", "LEV", "NUM", "MAT", "MRK", "LUK"], ["JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "JHN"], ["ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL"], ["JOB", "PSA", "PRO", "ECC", "ISA", "JER", "EZK"], ["HOS", "JOL", "AMO", "OBA", "MIC", "NAM", "HAB", "ZEP", "HAG", "TIT", "PHM", "JAS", "2PE", "1JN"]];
function booksCat(seed: string): BoardCat {
  return { name: "Books of the Bible", qs: NEXT_FROM.map((ids, i) => {
    const from = getBook(shuffled(ids, `${seed}:bn${i}`)[0])!, next = BOOKS[from.order]; // `order` is 1-based, so BOOKS[order] is the next one
    const near = BOOKS.filter((b) => b.id !== next.id && b.id !== from.id && Math.abs(b.order - next.order) <= 6);
    return { q: `Which book comes right after ${from.name}?`, ...mix(next.name, shuffled(near, `${seed}:bno${i}`).slice(0, 3).map((b) => b.name), `${seed}:bnm${i}`) };
  }) };
}
// In the passage: five of the practice questions (multiple choice), each tied to its passage
function passageCat(seed: string): BoardCat {
  const qs = shuffled(GRADED.filter((q) => q.type === "choice" && q.options && q.answer !== undefined), `bp:${seed}`).slice(0, 5);
  return { name: "In the passage", qs: qs.map((q, i) => {
    const right = q.options![q.answer!];
    return { q: q.prompt, ...mix(right, q.options!.filter((_, k) => k !== q.answer), `${seed}:bpm${i}`), ref: formatRef(q.ref) };
  }) };
}
/** a fresh ready-made board: the same seed always deals the same board */
export function dealBoard(seed: string): Board {
  return { id: `ready:${seed}`, title: "Ready-made board", cats: [whoCat(seed), whichCat(seed), firstCat(seed), booksCat(seed), passageCat(seed)], createdAt: Date.now() };
}

/* ── checking a board from the Study Guide or a shared link ── */
const txt = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
/** a board with exactly five categories of five questions, or the problems found; references must parse */
export function checkBoard(raw: unknown): { board: Board } | { problems: string[] } {
  const o = (raw ?? {}) as Record<string, unknown>, problems: string[] = [];
  const title = txt(o.title, 60);
  if (!title) problems.push("no title");
  const cats = (Array.isArray(o.cats) ? o.cats : Array.isArray(o.categories) ? o.categories : []).slice(0, BOARD_CATS).map((c, ci) => {
    const co = (c ?? {}) as Record<string, unknown>;
    const name = txt(co.name, 40);
    if (!name) problems.push(`category ${ci + 1} has no name`);
    const qs = (Array.isArray(co.qs) ? co.qs : Array.isArray(co.questions) ? co.questions : []).slice(0, 5).map((x, qi) => {
      const q = (x ?? {}) as Record<string, unknown>;
      const text = txt(q.q ?? q.question, 240);
      const options = (Array.isArray(q.options) ? q.options : []).map((v) => txt(v, 120)).filter(Boolean).slice(0, 4);
      const answer = typeof q.answer === "number" ? Math.round(q.answer) : -1;
      const where = `${name || `category ${ci + 1}`}, ${BOARD_VALUES[qi]}`;
      if (!text || options.length < 2 || answer < 0 || answer >= options.length || new Set(options.map((v) => v.toLowerCase())).size !== options.length) problems.push(`${where}: needs a question, 2–4 different options and the right one's index`);
      const ref = txt(q.ref, 40), quote = txt(q.quote, 40);
      const okRef = (s: string) => { const r = parseRef(s); return r.ok ? formatRef(r.ref) : undefined; };
      if (ref && !okRef(ref)) problems.push(`${where}: unknown reference “${ref}”`);
      return { q: text, options, answer, ...(ref && okRef(ref) ? { ref: okRef(ref) } : {}), ...(quote && okRef(quote) ? { quote: okRef(quote) } : {}) };
    });
    if (qs.length !== 5) problems.push(`${name || `category ${ci + 1}`} needs 5 questions (100 to 500)`);
    return { name, qs };
  });
  if (cats.length !== BOARD_CATS) problems.push(`needs ${BOARD_CATS} categories`);
  if (problems.length) return { problems };
  return { board: { id: `board_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title, cats, createdAt: Date.now(), ...(o.byGuide ? { byGuide: true } : {}) } };
}

/* ── saved boards (this device) ── */
export interface BoardsState { boards: Board[] }
export const boardsStore = createStore<BoardsState>("boards", () => ({ boards: [] }), (raw) => ({ boards: Array.isArray((raw as BoardsState)?.boards) ? (raw as BoardsState).boards : [] }));
/** keeps a board (newest first, up to 30); a board already saved is replaced */
export function saveBoard(b: Board): Board {
  const kept = { ...b, id: b.id.startsWith("ready:") ? `board_${Date.now().toString(36)}` : b.id, title: b.id.startsWith("ready:") ? `Ready-made · ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : b.title };
  boardsStore.set((s) => ({ boards: [kept, ...s.boards.filter((x) => x.id !== kept.id)].slice(0, 30) }));
  return kept;
}
/** this device's boards and the account's, combined on sign-in: every board from either side, the newer copy of one
 *  that is on both, newest first, up to 30 (a board deleted on another device while this one was away comes back) */
export function mergeBoards(local: BoardsState, remote: unknown): BoardsState {
  const theirs = Array.isArray((remote as BoardsState)?.boards) ? (remote as BoardsState).boards : [];
  const all = new Map<string, Board>();
  for (const b of [...theirs, ...(local?.boards ?? [])]) { const had = all.get(b.id); if (!had || (b.createdAt ?? 0) >= (had.createdAt ?? 0)) all.set(b.id, b); }
  return { boards: [...all.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, 30) };
}
export const removeBoard = (id: string) => boardsStore.set((s) => ({ boards: s.boards.filter((x) => x.id !== id) }));

/* ── share links: the board packed into the address (#b=…) ── */
const toB64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const src = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(data); c.close(); } });
  return new Uint8Array(await new Response(src.pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
}
export async function packBoard(b: Board): Promise<string> {
  const lean = { title: b.title, cats: b.cats.map((c) => ({ name: c.name, qs: c.qs.map((q) => ({ q: q.q, options: q.options, answer: q.answer, ...(q.ref ? { ref: q.ref } : {}), ...(q.quote ? { quote: q.quote } : {}) })) })) };
  return toB64(await pipe(new TextEncoder().encode(JSON.stringify(lean)), new CompressionStream("deflate-raw")));
}
/** a shared board from a link, checked like a Study Guide board; null when the link is broken */
export async function unpackBoard(code: string): Promise<Board | null> {
  try {
    const json = new TextDecoder().decode(await pipe(fromB64(code), new DecompressionStream("deflate-raw")));
    const r = checkBoard(JSON.parse(json));
    return "board" in r ? { ...r.board, shared: true } : null;
  } catch { return null; }
}
