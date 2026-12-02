// The Reader's listening data (Scripture Audio chapters and Bible Cinema episodes). Until Dec 2026 the whole collection
// (~3 MB of script) loaded the first time the Reader opened. Now the build writes one small file per chapter
// (lib/listenSplit.ts, vite.config.ts → listen/*.json) and the Reader fetches only what the open chapter and the next
// one need, plus a tiny index of which chapters have anything (audit F15). The data files the owner's tools write are
// unchanged; the dev server builds these files from them on every request, so a newly written chapter shows at once.
import { useEffect, useState } from "react";
import type { Drama } from "@/content/dramas";
import type { Episode } from "@/content/cinema/types";
import type { ChapterFile, ListenIndex } from "./listenSplit";
import { adjacentChapter } from "./refs";

export interface ListenData {
  dramaFor: (book: string, ch: number) => Drama | undefined;
  episodeFor: (book: string, ch: number) => Episode | undefined;
  trailerFor: (book: string) => Episode | undefined;
}
type Spot = { book: string; ch: number };

const V = typeof __LISTEN_VERSION__ === "string" ? __LISTEN_VERSION__ : "dev";
let index: Promise<ListenIndex> | null = null;
const chapters = new Map<string, Promise<ChapterFile>>();
const trailers = new Map<string, Promise<Episode | undefined>>();
const done = new Map<string, ChapterFile>(), doneTrailers = new Map<string, Episode | undefined>();

const getJson = async <T,>(path: string): Promise<T> => {
  const r = await fetch(path, { cache: "default" });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json() as Promise<T>;
};
function loadIndex() {
  index ??= getJson<ListenIndex>(`/listen/index.json?v=${V}`);
  index.catch(() => { index = null; }); // offline: try again next time
  return index;
}
function loadChapter(idx: ListenIndex, s: Spot): Promise<ChapterFile> {
  const key = `${s.book}-${s.ch}`;
  const has = idx[s.book] && (idx[s.book].d.includes(s.ch) || idx[s.book].e.includes(s.ch));
  if (!has) { done.set(key, {}); return Promise.resolve({}); }
  let p = chapters.get(key);
  if (!p) {
    p = getJson<ChapterFile>(`/listen/${key}.json?v=${V}`).then((c) => { done.set(key, c); return c; });
    p.catch(() => chapters.delete(key));
    chapters.set(key, p);
  }
  return p;
}
function loadTrailer(idx: ListenIndex, book: string): Promise<Episode | undefined> {
  if (!idx[book]?.t) { doneTrailers.set(book, undefined); return Promise.resolve(undefined); }
  let p = trailers.get(book);
  if (!p) { p = getJson<Episode>(`/listen/${book}-trailer.json?v=${V}`).then((e) => { doneTrailers.set(book, e); return e; }); trailers.set(book, p); }
  return p;
}

/** answers from what has been loaded (a chapter that wasn't asked for answers "nothing") */
const view: ListenData = {
  dramaFor: (book, ch) => done.get(`${book}-${ch}`)?.drama,
  episodeFor: (book, ch) => done.get(`${book}-${ch}`)?.episode,
  trailerFor: (book) => doneTrailers.get(book),
};

/** loads what these chapters need (and each one's next chapter, for "Next chapter"), then answers for them */
export async function loadListenFor(spots: Spot[]): Promise<ListenData> {
  const idx = await loadIndex();
  const all = new Map<string, Spot>();
  for (const s of spots) {
    all.set(`${s.book}-${s.ch}`, s);
    const n = adjacentChapter(s.book, s.ch, 1);
    if (n) all.set(`${n.book}-${n.ch}`, n);
  }
  await Promise.all([...[...all.values()].map((s) => loadChapter(idx, s)), ...[...new Set(spots.map((s) => s.book))].map((b) => loadTrailer(idx, b))]);
  return view;
}

/** the listen data for the chapter on screen, or null while it loads */
export function useListenData(spot: Spot | null): ListenData | null {
  const key = spot ? `${spot.book}-${spot.ch}` : "";
  const ready = () => !!spot && done.has(key) && doneTrailers.has(spot.book) && (() => { const n = adjacentChapter(spot.book, spot.ch, 1); return !n || done.has(`${n.book}-${n.ch}`); })();
  const [data, setData] = useState<ListenData | null>(ready() ? view : null);
  useEffect(() => {
    if (!spot) return;
    if (ready()) { setData(view); return; }
    let on = true;
    loadListenFor([spot]).then((d) => { if (on) setData(d); }).catch(() => {});
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the chapter (key) is what matters
  }, [key]);
  return data;
}
