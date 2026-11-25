// Loads the imported edition text (public/data/<edition>/<BOOK>.json) and answers passage questions.
import manifest from "@/data/web-manifest.json";
import { BOOKS, type Ref, expandRef, getBook } from "./refs";

export interface Seg { v: number; t: string }
export interface Block { k: string; t?: string; s?: Seg[] }
export interface Chapter { n: number; blocks: Block[]; notes?: { ref: string; t: string }[] }
export interface BookData { id: string; chapters: Chapter[] }
export interface Verse { ch: number; v: number; text: string }

export interface Edition {
  id: string; name: string; abbreviation: string; variant: string; language: string; locale: string;
  direction: "ltr" | "rtl"; license: string; publisher: string; sourceUrl: string; detailsUrl: string; dataPath: string;
  textVersion: string;
}
/** Editions are registered by metadata + data path. A comparison control appears only when more than one exists. */
export const EDITIONS: Edition[] = [
  { ...(manifest.edition as Omit<Edition, "dataPath">), direction: "ltr", dataPath: "/data/web" },
];
export const getEdition = (id: string): Edition => EDITIONS.find((e) => e.id === id) ?? EDITIONS[0];

const cache = new Map<string, Promise<BookData>>();
const loaded = new Map<string, BookData>();

export function loadBook(book: string, ed = EDITIONS[0].id): Promise<BookData> {
  const key = `${ed}:${book}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(`${getEdition(ed).dataPath}/${book}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load ${book} (${r.status})`);
        return r.json() as Promise<BookData>;
      })
      .then((d) => { loaded.set(key, d); return d; })
      .catch((e) => { cache.delete(key); throw e; });
    cache.set(key, p);
  }
  return p;
}
export const getLoadedBook = (book: string, ed = EDITIONS[0].id) => loaded.get(`${ed}:${book}`);
/** Test hook: seed the cache without fetch. */
export function seedBook(book: string, data: BookData, ed = EDITIONS[0].id) {
  loaded.set(`${ed}:${book}`, data);
  cache.set(`${ed}:${book}`, Promise.resolve(data));
}

export const NOTE_TOKEN = /⟦(\d+)⟧/g;
export const stripTokens = (s: string) => s.replace(NOTE_TOKEN, "");

/** Canonical verse text list for a chapter: segments of one verse joined with single spaces. */
export function chapterVerses(ch: Chapter): Verse[] {
  const m = new Map<number, string[]>();
  for (const b of ch.blocks) for (const s of b.s ?? []) {
    if (s.v <= 0) continue;
    const arr = m.get(s.v) ?? [];
    arr.push(stripTokens(s.t).trim());
    m.set(s.v, arr);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([v, parts]) => ({ ch: ch.n, v, text: parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim() }));
}

/** Exact text of a passage in the loaded edition. Resolves after the book loads. */
export async function getPassage(ref: Ref): Promise<Verse[]> {
  const data = await loadBook(ref.book, ref.ed);
  return passageFromBook(data, ref);
}
export function passageFromBook(data: BookData, ref: Ref): Verse[] {
  const want = expandRef(ref);
  const byCh = new Map<number, Map<number, string>>();
  for (const c of data.chapters) {
    if (c.n < ref.ch || c.n > (ref.ch2 ?? ref.ch)) continue;
    byCh.set(c.n, new Map(chapterVerses(c).map((v) => [v.v, v.text])));
  }
  const out: Verse[] = [];
  for (const { ch, v } of want) {
    const t = byCh.get(ch)?.get(v);
    if (t !== undefined) out.push({ ch, v, text: t });
  }
  return out;
}
export const joinVerses = (vs: Verse[]) => vs.map((v) => v.text).join(" ");

/* ───────── search index across the whole loaded edition ───────── */
export interface IndexedVerse { book: string; ch: number; v: number; text: string; lower: string }
const index: IndexedVerse[] = [];
const indexed = new Set<string>();
let indexing: Promise<void> | null = null;
export const indexProgress = () => ({ done: indexed.size, total: BOOKS.length });

export function indexBookData(d: BookData) {
  if (indexed.has(d.id)) return;
  indexed.add(d.id);
  for (const c of d.chapters) for (const v of chapterVerses(c)) index.push({ book: d.id, ch: v.ch, v: v.v, text: v.text, lower: v.text.toLowerCase() });
}
export function ensureIndex(onProgress?: () => void): Promise<void> {
  if (!indexing) {
    indexing = (async () => {
      const queue = BOOKS.map((b) => b.id);
      const worker = async () => {
        for (let id = queue.shift(); id; id = queue.shift()) {
          try { indexBookData(await loadBook(id)); onProgress?.(); } catch { /* surfaced via incomplete progress */ }
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    })();
  }
  return indexing;
}

export interface VerseHit extends IndexedVerse { score: number }
export function searchVerses(query: string, limit = 40): VerseHit[] {
  const q = query.trim().toLowerCase().replace(/[“”"]/g, "");
  if (q.length < 3) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const hits: VerseHit[] = [];
  for (const e of index) {
    if (!terms.every((t) => e.lower.includes(t))) continue;
    let score = 1;
    if (e.lower.includes(q)) score += 5;
    if (terms.length > 1) score += 1;
    // whole-word bonus
    if (terms.every((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(e.lower))) score += 2;
    hits.push({ ...e, score });
  }
  hits.sort((a, b) => b.score - a.score || (getBook(a.book)!.order - getBook(b.book)!.order) || a.ch - b.ch || a.v - b.v);
  return hits.slice(0, limit);
}
export function countVerseMatches(query: string): number {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.join("").length < 3) return 0;
  let n = 0;
  for (const e of index) if (terms.every((t) => e.lower.includes(t))) n++;
  return n;
}

export const NOTE_TOKEN_SPLIT = /(⟦\d+⟧)/;
