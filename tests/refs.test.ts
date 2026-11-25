import { describe, expect, it } from "vitest";
import { adjacentChapter, expandRef, formatRef, overlaps, parseRef, refFromPath, refToPath, suggestBooks } from "@/lib/refs";

const ok = (s: string) => { const p = parseRef(s); if (!p.ok) throw new Error(p.error); return p.ref; };

describe("reference parser", () => {
  it("parses whole chapters, verses and ranges", () => {
    expect(ok("Hebrews 11")).toMatchObject({ book: "HEB", ch: 11 });
    expect(ok("Heb 11:1–3")).toMatchObject({ book: "HEB", ch: 11, v1: 1, v2: 3 });
    expect(ok("Jn 3:16")).toMatchObject({ book: "JHN", ch: 3, v1: 16 });
    expect(ok("jn 3:16").v2).toBeUndefined();
  });
  it("handles numbered books and spacing/punctuation variants", () => {
    expect(ok("1 Cor 13")).toMatchObject({ book: "1CO", ch: 13 });
    expect(ok("1cor13")).toMatchObject({ book: "1CO", ch: 13 });
    expect(ok("I Corinthians 13:4-7")).toMatchObject({ book: "1CO", v1: 4, v2: 7 });
    expect(ok("2 Tim. 3:16")).toMatchObject({ book: "2TI", ch: 3, v1: 16 });
    expect(ok("3 John 4")).toMatchObject({ book: "3JN", ch: 1, v1: 4 });
    expect(ok("Rev 3")).toMatchObject({ book: "REV", ch: 3 });
    expect(ok("Isaiah 40:11")).toMatchObject({ book: "ISA" });
    expect(ok("Song of Songs 2:1")).toMatchObject({ book: "SNG" });
  });
  it("supports one-chapter books and cross-chapter ranges", () => {
    expect(ok("Jude 5")).toMatchObject({ book: "JUD", ch: 1, v1: 5 });
    expect(ok("Obadiah 1-4")).toMatchObject({ ch: 1, v1: 1, v2: 4 });
    expect(ok("Mark 15:33-16:8")).toMatchObject({ ch: 15, v1: 33, ch2: 16, v2: 8 });
    expect(ok("John 3-4")).toMatchObject({ ch: 3, ch2: 4 });
  });
  it("rejects invalid references with a clear reason and keeps suggestions", () => {
    const a = parseRef("Psalm 151"); expect(a.ok).toBe(false); if (!a.ok) expect(a.error).toMatch(/150 chapters/);
    const b = parseRef("Hebrews 11:41"); expect(b.ok).toBe(false); if (!b.ok) expect(b.error).toMatch(/40 verses/);
    const c = parseRef("Hebrew 11"); expect(c.ok).toBe(false); if (!c.ok) expect(c.suggestions.map((s) => s.id)).toContain("HEB");
    const d = parseRef("Genesis 1:10-3"); expect(d.ok).toBe(false);
    expect(parseRef("").ok).toBe(false);
    expect(parseRef("xyzzy 4").ok).toBe(false);
  });
  it("formats and round-trips through routes", () => {
    const r = ok("Heb 11:1-3");
    expect(formatRef(r)).toBe("Hebrews 11:1–3");
    expect(refToPath(r)).toBe("/read/hebrews/11/1-3");
    const back = refFromPath("hebrews", "11", "1-3", "");
    expect(back.ok && back.ref).toEqual(r);
    const song = refFromPath("song-of-solomon", "2", undefined, "");
    expect(song.ok && song.ref.book).toBe("SNG");
    const cross = ok("Mark 15:33-16:8");
    const [path, qs] = refToPath(cross).split("?");
    const [, , slug, ch, v] = path.split("/");
    const re = refFromPath(slug, ch, v, "?" + qs);
    expect(re.ok && re.ref).toEqual(cross);
  });
  it("expands ranges and compares them", () => {
    expect(expandRef(ok("Heb 11:1-3")).map((x) => x.v)).toEqual([1, 2, 3]);
    expect(expandRef(ok("Psalm 23")).length).toBe(6);
    expect(overlaps(ok("Heb 11:8-10"), ok("Heb 11:10-12"))).toBe(true);
    expect(overlaps(ok("Heb 11:8-10"), ok("Heb 11:11"))).toBe(false);
    expect(overlaps(ok("Heb 11"), ok("Heb 11:40"))).toBe(true);
  });
  it("moves across book boundaries in canonical order", () => {
    expect(adjacentChapter("GEN", 50, 1)).toEqual({ book: "EXO", ch: 1 });
    expect(adjacentChapter("MAL", 4, 1)).toEqual({ book: "MAT", ch: 1 });
    expect(adjacentChapter("MAT", 1, -1)).toEqual({ book: "MAL", ch: 4 });
    expect(adjacentChapter("REV", 22, 1)).toBeNull();
    expect(adjacentChapter("GEN", 1, -1)).toBeNull();
  });
  it("suggests close book names", () => { expect(suggestBooks("Revelations")[0]?.id).toBe("REV"); });
});
