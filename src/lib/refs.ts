// Typed passage references + the one parser used by Search, Reader, Studio, Ask and deep links.
import booksJson from "@/data/books.json";
import verseCounts from "@/data/verse-counts.json";

export interface Book { id: string; name: string; chapters: number; testament: "OT" | "NT"; order: number }
export const BOOKS = booksJson as Book[];
export const DEFAULT_EDITION = "eng-webp";

/** A passage in one edition. Whole chapter: no v1. Cross-chapter range: ch2 (+ v2 = verse in ch2). */
export interface Ref { book: string; ch: number; v1?: number; v2?: number; ch2?: number; ed: string }

const byId = new Map(BOOKS.map((b) => [b.id, b]));
export const getBook = (id: string): Book | undefined => byId.get(id);
export const bookSlug = (id: string) => (byId.get(id)?.name ?? id).toLowerCase().replace(/\s+/g, "-");
const bySlug = new Map(BOOKS.map((b) => [bookSlug(b.id), b]));
export const bookFromSlug = (slug: string): Book | undefined => bySlug.get(slug.toLowerCase()) ?? byId.get(slug.toUpperCase());

export const chapterVerseCount = (book: string, ch: number): number =>
  ((verseCounts as Record<string, number[]>)[book] ?? [])[ch - 1] ?? 0;

/* ───────── aliases ───────── */
const ALIASES: Record<string, string[]> = {
  GEN: ["genesis", "gen", "ge", "gn"],
  EXO: ["exodus", "exod", "exo", "ex"],
  LEV: ["leviticus", "lev", "le", "lv"],
  NUM: ["numbers", "num", "nu", "nm", "nb"],
  DEU: ["deuteronomy", "deut", "deu", "dt", "de"],
  JOS: ["joshua", "josh", "jos", "jsh"],
  JDG: ["judges", "judg", "jdg", "jg", "jdgs"],
  RUT: ["ruth", "rut", "ru", "rth"],
  "1SA": ["1 samuel", "1 sam", "1 sa", "1sm", "1 sm", "first samuel"],
  "2SA": ["2 samuel", "2 sam", "2 sa", "2sm", "2 sm", "second samuel"],
  "1KI": ["1 kings", "1 kgs", "1 ki", "1kin", "first kings"],
  "2KI": ["2 kings", "2 kgs", "2 ki", "2kin", "second kings"],
  "1CH": ["1 chronicles", "1 chron", "1 chr", "1 ch", "first chronicles"],
  "2CH": ["2 chronicles", "2 chron", "2 chr", "2 ch", "second chronicles"],
  EZR: ["ezra", "ezr"],
  NEH: ["nehemiah", "neh", "ne"],
  EST: ["esther", "esth", "est", "es"],
  JOB: ["job", "jb"],
  PSA: ["psalms", "psalm", "ps", "psa", "pslm", "psm", "pss"],
  PRO: ["proverbs", "prov", "pro", "prv", "pr"],
  ECC: ["ecclesiastes", "eccles", "eccl", "ecc", "ec", "qoheleth"],
  SNG: ["song of solomon", "song of songs", "song", "sos", "sng", "ss", "canticles", "cant"],
  ISA: ["isaiah", "isa", "is"],
  JER: ["jeremiah", "jer", "je"],
  LAM: ["lamentations", "lam", "la"],
  EZK: ["ezekiel", "ezek", "eze", "ezk"],
  DAN: ["daniel", "dan", "da", "dn"],
  HOS: ["hosea", "hos", "ho"],
  JOL: ["joel", "joe", "jl"],
  AMO: ["amos", "am"],
  OBA: ["obadiah", "obad", "oba", "ob"],
  JON: ["jonah", "jon", "jnh"],
  MIC: ["micah", "mic", "mc"],
  NAM: ["nahum", "nah", "na"],
  HAB: ["habakkuk", "hab", "hb"],
  ZEP: ["zephaniah", "zeph", "zep", "zp"],
  HAG: ["haggai", "hag", "hg"],
  ZEC: ["zechariah", "zech", "zec", "zc"],
  MAL: ["malachi", "mal", "ml"],
  MAT: ["matthew", "matt", "mat", "mt"],
  MRK: ["mark", "mrk", "mar", "mk", "mr"],
  LUK: ["luke", "luk", "lk"],
  JHN: ["john", "jhn", "joh", "jn"],
  ACT: ["acts", "act", "ac", "acts of the apostles"],
  ROM: ["romans", "rom", "ro", "rm"],
  "1CO": ["1 corinthians", "1 cor", "1 co", "first corinthians"],
  "2CO": ["2 corinthians", "2 cor", "2 co", "second corinthians"],
  GAL: ["galatians", "gal", "ga"],
  EPH: ["ephesians", "eph", "ephes"],
  PHP: ["philippians", "phil", "php", "pp"],
  COL: ["colossians", "col", "co"],
  "1TH": ["1 thessalonians", "1 thess", "1 thes", "1 th", "first thessalonians"],
  "2TH": ["2 thessalonians", "2 thess", "2 thes", "2 th", "second thessalonians"],
  "1TI": ["1 timothy", "1 tim", "1 ti", "first timothy"],
  "2TI": ["2 timothy", "2 tim", "2 ti", "second timothy"],
  TIT: ["titus", "tit", "ti"],
  PHM: ["philemon", "philem", "phm", "pm"],
  HEB: ["hebrews", "heb", "he"],
  JAS: ["james", "jas", "jm"],
  "1PE": ["1 peter", "1 pet", "1 pe", "1pt", "1 pt", "first peter"],
  "2PE": ["2 peter", "2 pet", "2 pe", "2pt", "2 pt", "second peter"],
  "1JN": ["1 john", "1 jn", "1 jhn", "1 joh", "first john"],
  "2JN": ["2 john", "2 jn", "2 jhn", "2 joh", "second john"],
  "3JN": ["3 john", "3 jn", "3 jhn", "3 joh", "third john"],
  JUD: ["jude", "jud", "jd"],
  REV: ["revelation", "revelations", "rev", "re", "the revelation", "apocalypse"],
};
const aliasMap = new Map<string, string>();
for (const [id, list] of Object.entries(ALIASES)) for (const a of list) aliasMap.set(a, id);
for (const b of BOOKS) aliasMap.set(b.name.toLowerCase(), b.id);

function normBook(s: string): string {
  let t = s.toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/^(?:i{1,3}\s+|1st\s*|2nd\s*|3rd\s*|first\s+|second\s+|third\s+)(?=[a-z])/, (m) => {
    const x = m.trim();
    return ({ i: "1 ", ii: "2 ", iii: "3 ", "1st": "1 ", "2nd": "2 ", "3rd": "3 ", first: "1 ", second: "2 ", third: "3 " } as Record<string, string>)[x] ?? m;
  });
  t = t.replace(/^([123])(?=[a-z])/, "$1 ");
  t = t.replace(/^(the book of|book of)\s+/, "").replace(/^the gospel (according )?to\s+/, "").replace(/^(the )?(epistle|letter) (of|to)( the)?\s+/, "");
  return t;
}
export function lookupBook(s: string): Book | undefined {
  const id = aliasMap.get(normBook(s));
  return id ? byId.get(id) : undefined;
}

function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function suggestBooks(s: string, limit = 3): Book[] {
  const t = normBook(s);
  if (!t) return [];
  const scored = BOOKS.map((b) => {
    const n = b.name.toLowerCase();
    const score = n.startsWith(t) || t.startsWith(n) ? 0 : n.includes(t) ? 1 : Math.min(lev(t, n), ...(ALIASES[b.id] ?? []).map((a) => lev(t, a)));
    return { b, score };
  }).filter((x) => x.score <= Math.max(2, Math.floor(t.length / 3))).sort((a, b) => a.score - b.score || a.b.order - b.b.order);
  return scored.slice(0, limit).map((x) => x.b);
}

/* ───────── parsing ───────── */
export type ParseResult = { ok: true; ref: Ref } | { ok: false; error: string; suggestions: Book[] };

const DASH = /[–—−]/g;
const RE = /^(.*?[a-z.])\s*(\d+)?(?:\s*[:.]\s*(\d+)(?:\s*-\s*(?:(\d+)\s*[:.]\s*)?(\d+))?|\s*-\s*(\d+))?$/;

export function parseRef(input: string, ed = DEFAULT_EDITION): ParseResult {
  const raw = input.trim().replace(DASH, "-").replace(/\s+/g, " ");
  if (!raw) return { ok: false, error: "Type a passage, like Hebrews 11 or Jn 3:16.", suggestions: [] };
  const m = raw.toLowerCase().match(RE);
  if (!m) {
    return { ok: false, error: `“${input.trim()}” isn’t a reference I can read. Try “Heb 11:1–3”.`, suggestions: suggestBooks(raw.replace(/[\d:.\- ]+$/g, "")) };
  }
  const [, bookPart, chS, v1S, ch2S, v2S, chEndS] = m;
  const book = lookupBook(bookPart);
  if (!book) {
    const sug = suggestBooks(bookPart);
    return {
      ok: false,
      error: sug.length ? `No book called “${bookPart.trim()}”. Did you mean ${sug.map((b) => b.name).join(", ")}?` : `No book called “${bookPart.trim()}” in this edition.`,
      suggestions: sug,
    };
  }
  const single = book.chapters === 1;
  let ch = chS ? parseInt(chS, 10) : 1;
  let v1: number | undefined = v1S ? parseInt(v1S, 10) : undefined;
  let v2: number | undefined = v2S ? parseInt(v2S, 10) : undefined;
  let ch2: number | undefined = ch2S ? parseInt(ch2S, 10) : undefined;
  // "Jude 5" / "Obadiah 1-4": numbers belong to verses in a one-chapter book
  if (single && chS && !v1S) {
    v1 = ch;
    ch = 1;
    if (chEndS) v2 = parseInt(chEndS, 10);
  } else if (chEndS) {
    ch2 = parseInt(chEndS, 10); // "John 3-4" → chapter range
  }
  if (ch < 1 || ch > book.chapters) {
    return { ok: false, error: `${book.name} has ${book.chapters} chapter${book.chapters === 1 ? "" : "s"}; there is no chapter ${ch}.`, suggestions: [book] };
  }
  if (ch2 !== undefined) {
    if (ch2 > book.chapters) return { ok: false, error: `${book.name} has ${book.chapters} chapters; there is no chapter ${ch2}.`, suggestions: [book] };
    if (ch2 < ch || (ch2 === ch && v2 === undefined)) return { ok: false, error: `The range ends before it starts (${book.name} ${ch}–${ch2}).`, suggestions: [] };
    if (ch2 === ch) ch2 = undefined;
  }
  const max1 = chapterVerseCount(book.id, ch);
  if (v1 !== undefined) {
    if (v1 < 1 || v1 > max1) return { ok: false, error: `${book.name} ${ch} has ${max1} verses; there is no verse ${v1}.`, suggestions: [] };
  }
  if (v2 !== undefined) {
    const endCh = ch2 ?? ch;
    const maxE = chapterVerseCount(book.id, endCh);
    if (v2 < 1 || v2 > maxE) return { ok: false, error: `${book.name} ${endCh} has ${maxE} verses; there is no verse ${v2}.`, suggestions: [] };
    if (!ch2 && v1 !== undefined && v2 < v1) return { ok: false, error: `The verse range runs backwards (${v1}–${v2}).`, suggestions: [] };
    if (!ch2 && v1 !== undefined && v2 === v1) v2 = undefined;
  }
  const ref: Ref = { book: book.id, ch, ed };
  if (v1 !== undefined) ref.v1 = v1;
  if (v2 !== undefined) ref.v2 = v2;
  if (ch2 !== undefined) ref.ch2 = ch2;
  return { ok: true, ref };
}

/** For authored content: a ref string that must be valid (throws at import so bad data fails tests). */
export function R(s: string, ed = DEFAULT_EDITION): Ref {
  const p = parseRef(s, ed);
  if (!p.ok) throw new Error(`Bad authored reference “${s}”: ${p.error}`);
  return p.ref;
}

/** a book's standard short name, in canonical order (Gen, Exod … Rev) */
const ABBR = "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thes 2Thes 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1Jn 2Jn 3Jn Jude Rev".split(" ");
export const bookAbbr = (id: string) => { const b = getBook(id); return b ? ABBR[b.order - 1] ?? b.name : id; };
/* ───────── formatting ───────── */
export function formatRef(r: Ref, opts: { abbr?: boolean } = {}): string {
  const b = getBook(r.book);
  const name = b ? (opts.abbr ? (ALIASES[b.id]?.[1] ?? b.name).replace(/^\w|\s\w/g, (c) => c.toUpperCase()) : b.name) : r.book;
  const single = b?.chapters === 1;
  const sep = "–";
  if (r.ch2 !== undefined) {
    return r.v1 !== undefined ? `${name} ${r.ch}:${r.v1}${sep}${r.ch2}:${r.v2}` : `${name} ${r.ch}${sep}${r.ch2}`;
  }
  if (r.v1 === undefined) return single ? name : `${name} ${r.ch}`;
  const base = single ? `${name} ${r.v1}` : `${name} ${r.ch}:${r.v1}`;
  return r.v2 !== undefined ? `${base}${sep}${r.v2}` : base;
}

export function refKey(r: Ref): string {
  return `${r.book}.${r.ch}${r.v1 !== undefined ? "." + r.v1 : ""}${r.ch2 !== undefined ? "~" + r.ch2 : ""}${r.v2 !== undefined ? "-" + r.v2 : ""}@${r.ed}`;
}

export function refToPath(r: Ref): string {
  let p = `/read/${bookSlug(r.book)}/${r.ch}`;
  if (r.v1 !== undefined) p += `/${r.v1}${r.v2 !== undefined && r.ch2 === undefined ? "-" + r.v2 : ""}`;
  const q = new URLSearchParams();
  if (r.ch2 !== undefined) q.set("to", `${r.ch2}${r.v2 !== undefined ? ":" + r.v2 : ""}`);
  if (r.ed !== DEFAULT_EDITION) q.set("ed", r.ed);
  const qs = q.toString();
  return qs ? `${p}?${qs}` : p;
}

export function refFromPath(slug: string, ch?: string, verses?: string, search = ""): ParseResult {
  const book = bookFromSlug(slug);
  const sp = new URLSearchParams(search);
  const ed = sp.get("ed") ?? DEFAULT_EDITION;
  if (!book) return { ok: false, error: `There is no book called “${slug}”.`, suggestions: suggestBooks(slug.replace(/-/g, " ")) };
  let s = `${book.name} ${ch ?? 1}`;
  if (verses) s += `:${verses}`;
  const to = sp.get("to");
  if (to) s += `-${to}`;
  return parseRef(s, ed);
}

/* ───────── comparison helpers ───────── */
const lo = (r: Ref): [number, number] => [r.ch, r.v1 ?? 0];
const hi = (r: Ref): [number, number] => (r.ch2 !== undefined ? [r.ch2, r.v2 ?? 9999] : r.v1 === undefined ? [r.ch, 9999] : [r.ch, r.v2 ?? r.v1]);
const cmp = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];
export function overlaps(a: Ref, b: Ref): boolean {
  return a.book === b.book && a.ed === b.ed && cmp(lo(a), hi(b)) <= 0 && cmp(lo(b), hi(a)) <= 0;
}
export function contains(outer: Ref, inner: Ref): boolean {
  return outer.book === inner.book && cmp(lo(outer), lo(inner)) <= 0 && cmp(hi(inner), hi(outer)) <= 0;
}
export function sameRef(a: Ref, b: Ref): boolean {
  return refKey(a) === refKey(b);
}
export function compareRefs(a: Ref, b: Ref): number {
  return (getBook(a.book)?.order ?? 0) - (getBook(b.book)?.order ?? 0) || cmp(lo(a), lo(b));
}

/** Verse addresses covered by a ref (whole chapter → every verse). */
export function expandRef(r: Ref): { ch: number; v: number }[] {
  const out: { ch: number; v: number }[] = [];
  const endCh = r.ch2 ?? r.ch;
  for (let c = r.ch; c <= endCh; c++) {
    const max = chapterVerseCount(r.book, c);
    const from = c === r.ch ? (r.v1 ?? 1) : 1;
    const to = c === endCh ? (r.ch2 !== undefined ? (r.v2 ?? max) : r.v1 === undefined ? max : (r.v2 ?? r.v1)) : max;
    for (let v = from; v <= to; v++) out.push({ ch: c, v });
  }
  return out;
}

/** Previous / next chapter following canonical order, crossing books. */
export function adjacentChapter(book: string, ch: number, dir: 1 | -1): { book: string; ch: number } | null {
  const b = getBook(book);
  if (!b) return null;
  if (dir === 1) {
    if (ch < b.chapters) return { book, ch: ch + 1 };
    const nb = BOOKS[b.order];
    return nb ? { book: nb.id, ch: 1 } : null;
  }
  if (ch > 1) return { book, ch: ch - 1 };
  const pb = BOOKS[b.order - 2];
  return pb ? { book: pb.id, ch: pb.chapters } : null;
}
