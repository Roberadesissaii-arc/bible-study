// The Reader's listening data, split per chapter at build time (audit F15). The source of truth stays exactly where the
// owner's production tools write it: src/content/dramas.ts (Scripture Audio) and src/content/cinema/* (Bible Cinema).
// From those, the build writes small files the Reader fetches for the chapter it shows:
//   listen/index.json            { BOOK: { d: [chapters with Scripture Audio], e: [chapters with an episode], t: trailer? } }
//   listen/<BOOK>-<ch>.json      { drama?, episode? }    (only for chapters that have one)
//   listen/<BOOK>-trailer.json   the book's Big Picture, only when that feature is switched on
// The lookups are the same as before: the first matching entry in the same order (tests/remediation.test.ts proves it
// for every chapter of every book).
import type { Drama } from "../content/dramas";
import type { Episode } from "../content/cinema/types";

export type ListenIndex = Record<string, { d: number[]; e: number[]; t?: true }>;
export interface ChapterFile { drama?: Drama; episode?: Episode }

/** the same rule as content/cinema episodeFor: not a reference proof, not a trailer, a ref naming the chapter */
const episodeMatches = (e: Episode, book: string, ch: number) =>
  !e.id.endsWith("-REF") && e.kind !== "trailer" && e.refs.some((r) => r.startsWith(`${book} ${ch}:`) || r === `${book} ${ch}`);
/** the chapters an episode's refs name, as [book, ch] pairs */
function chaptersOf(e: Episode): [string, number][] {
  const out: [string, number][] = [];
  for (const r of e.refs) { const m = /^([1-3A-Z]{3}) (\d+)(:|$)/.exec(r); if (m) out.push([m[1], Number(m[2])]); }
  return out;
}

export function buildListenFiles(dramas: Drama[], episodes: Episode[], bigPicture: boolean): Map<string, unknown> {
  const files = new Map<string, unknown>();
  const index: ListenIndex = {};
  const chapters = new Map<string, ChapterFile>();
  const at = (book: string, ch: number) => { const k = `${book}-${ch}`; let c = chapters.get(k); if (!c) { c = {}; chapters.set(k, c); } return c; };
  const entry = (book: string) => (index[book] ??= { d: [], e: [] });
  for (const d of dramas) {
    const c = at(d.book, d.ch);
    if (c.drama) continue; // the first one wins, as DRAMAS.find did
    c.drama = d; entry(d.book).d.push(d.ch);
  }
  for (const e of episodes) {
    for (const [book, ch] of chaptersOf(e)) {
      if (!episodeMatches(e, book, ch)) continue;
      const c = at(book, ch);
      if (c.episode) continue; // the first one in EPISODES order wins, as EPISODES.find did
      c.episode = e; entry(book).e.push(ch);
    }
  }
  for (const [k, c] of chapters) if (c.drama || c.episode) files.set(`${k}.json`, c);
  if (bigPicture) {
    for (const e of episodes) {
      if (e.kind !== "trailer" || e.status !== "published") continue;
      for (const book of new Set(e.refs.map((r) => r.split(" ")[0]))) {
        if (index[book]?.t || !e.refs.some((r) => r.startsWith(`${book} `))) continue;
        entry(book).t = true; files.set(`${book}-trailer.json`, e);
      }
    }
  }
  for (const v of Object.values(index)) { v.d.sort((a, b) => a - b); v.e.sort((a, b) => a - b); }
  files.set("index.json", index);
  return files;
}
