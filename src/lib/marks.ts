// Helpers that turn stored highlight / bookmark / note ranges into per-verse state, and edit ranges safely.
import { expandRef, refKey, type Ref } from "./refs";
import { libraryStore, addHighlight, removeHighlight, addBookmark, removeBookmark, type Library } from "./store";

export interface ChapterMarks { highlighted: Set<number>; bookmarked: Set<number>; notes: Map<number, string[]> }

export function marksForChapter(lib: Library, book: string, ch: number, ed: string): ChapterMarks {
  const out: ChapterMarks = { highlighted: new Set(), bookmarked: new Set(), notes: new Map() };
  const add = (r: Ref, f: (v: number) => void) => {
    if (r.book !== book || r.ed !== ed) return;
    for (const a of expandRef(r)) if (a.ch === ch) f(a.v);
  };
  for (const h of lib.highlights) add(h.ref, (v) => out.highlighted.add(v));
  for (const b of lib.bookmarks) add(b.ref, (v) => out.bookmarked.add(v));
  // a note is marked once, at the verse where its range starts
  for (const n of lib.notes) {
    if (n.ref.book !== book || n.ref.ed !== ed || n.ref.ch !== ch) continue;
    const v = n.ref.v1 ?? 1;
    out.notes.set(v, [...(out.notes.get(v) ?? []), n.id]);
  }
  return out;
}

const chapterRange = (r: Ref, v1: number, v2: number): Ref => ({ book: r.book, ch: r.ch, ed: r.ed, v1, ...(v2 !== v1 ? { v2 } : {}) });

/** Subtract `cut` from a one-chapter highlight, returning what remains (0, 1 or 2 ranges). */
export function subtractRange(hl: Ref, cut: Ref): Ref[] {
  if (hl.ch2 !== undefined || hl.book !== cut.book || hl.ch !== cut.ch || hl.ed !== cut.ed) return [hl];
  const hs = hl.v1 ?? 1, he = hl.v2 ?? hl.v1 ?? 999;
  const cs = cut.v1 ?? 1, ce = cut.v2 ?? cut.v1 ?? 999;
  if (ce < hs || cs > he) return [hl];
  const rest: Ref[] = [];
  if (cs > hs) rest.push(chapterRange(hl, hs, cs - 1));
  if (ce < he) rest.push(chapterRange(hl, ce + 1, he));
  return rest;
}

export function selectionFullyHighlighted(lib: Library, sel: Ref): boolean {
  const covered = new Set<number>();
  for (const h of lib.highlights) if (h.ref.book === sel.book && h.ref.ed === sel.ed) for (const a of expandRef(h.ref)) if (a.ch === sel.ch) covered.add(a.v);
  return expandRef(sel).every((a) => covered.has(a.v));
}

/** Toggle: highlight the selection, or remove highlighting from it if every verse is already highlighted. */
export function toggleHighlight(sel: Ref): "added" | "removed" {
  const lib = libraryStore.get();
  if (selectionFullyHighlighted(lib, sel)) {
    const overlapping = lib.highlights.filter((h) => h.ref.book === sel.book && h.ref.ed === sel.ed && h.ref.ch === sel.ch);
    for (const h of overlapping) {
      const rest = subtractRange(h.ref, sel);
      if (rest.length === 1 && refKey(rest[0]) === refKey(h.ref)) continue;
      removeHighlight(h.id);
      rest.forEach((r) => addHighlight(r));
    }
    return "removed";
  }
  addHighlight(sel);
  return "added";
}

export function toggleBookmark(sel: Ref): "added" | "removed" {
  const existing = libraryStore.get().bookmarks.find((b) => refKey(b.ref) === refKey(sel));
  if (existing) { removeBookmark(existing.id); return "removed"; }
  addBookmark(sel);
  return "added";
}
