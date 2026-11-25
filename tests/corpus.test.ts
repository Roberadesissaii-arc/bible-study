import { beforeAll, describe, expect, it } from "vitest";
import books from "@/data/books.json";
import manifest from "@/data/web-manifest.json";
import verseCounts from "@/data/verse-counts.json";
import { chapterVerses, getPassage, joinVerses, passageFromBook } from "@/lib/corpus";
import { parseRef } from "@/lib/refs";
import { loadFromDisk, seedAll } from "./helpers";

const ref = (s: string) => { const p = parseRef(s); if (!p.ok) throw new Error(p.error); return p.ref; };
beforeAll(() => seedAll());

describe("WEB (66-book) corpus", () => {
  it("has the full expected book and chapter structure", () => {
    expect(books).toHaveLength(66);
    expect(manifest.counts).toMatchObject({ books: 66, chapters: 1189 });
    expect(manifest.edition).toMatchObject({ ebibleId: "engwebp", publisher: "eBible.org" });
    expect(manifest.edition.sourceUrl).toBe("https://ebible.org/Scriptures/engwebp_usfm.zip");
    for (const b of books) {
      const d = loadFromDisk(b.id);
      expect(d.chapters, b.id).toHaveLength(b.chapters);
      d.chapters.forEach((c, i) => {
        expect(c.n).toBe(i + 1);
        const vs = chapterVerses(c);
        expect(vs.length, `${b.id} ${c.n}`).toBe((verseCounts as Record<string, number[]>)[b.id][i]);
        const raw = new Map<number, string>();
        for (const bl of c.blocks) for (const sg of bl.s ?? []) raw.set(sg.v, (raw.get(sg.v) ?? "") + sg.t);
        // a handful of verses carry only a publisher footnote (text-critical omissions such as Acts 8:37); all others have text
        vs.forEach((v, k) => {
          expect(v.v).toBe(k + 1);
          if (!v.text.length) expect(raw.get(v.v), `${b.id} ${c.n}:${v.v}`).toMatch(/⟦\d+⟧/);
          expect(v.text).not.toMatch(/\\|strong=|⟦/);
        });
      });
    }
    expect(manifest.counts.verses).toBe(31103);
  });
  it("matches faithful source text at spot-check passages across the corpus", async () => {
    const t = async (s: string) => joinVerses(await getPassage(ref(s)));
    expect(await t("Genesis 1:1")).toBe("In the beginning, God created the heavens and the earth.");
    expect(await t("Psalm 23:1")).toBe("The LORD is my shepherd; I shall lack nothing.");
    expect(await t("John 3:16")).toBe("For God so loved the world, that he gave his only born Son, that whoever believes in him should not perish, but have eternal life.");
    expect(await t("Hebrews 11:1")).toBe("Now faith is assurance of things hoped for, proof of things not seen.");
    expect(await t("Revelation 22:21")).toMatch(/^The grace of the Lord Jesus/);
    expect(await t("Malachi 4:6")).toMatch(/curse/);
  });
  it("returns exactly the selected verse range, no more or less", async () => {
    const vs = await getPassage(ref("Hebrews 11:1-3"));
    expect(vs.map((v) => v.v)).toEqual([1, 2, 3]);
    expect(vs[2].text.startsWith("By faith we understand")).toBe(true);
    const one = await getPassage(ref("Hebrews 11:8"));
    expect(one).toHaveLength(1);
    expect(one[0].text).toMatch(/^By faith Abraham, when he was called/);
    const whole = await getPassage(ref("Psalm 23"));
    expect(whole).toHaveLength(6);
    const cross = await getPassage(ref("Mark 15:44-16:2"));
    expect(cross.map((v) => `${v.ch}:${v.v}`)).toEqual(["15:44", "15:45", "15:46", "15:47", "16:1", "16:2"]);
    expect(passageFromBook(loadFromDisk("HEB"), ref("Heb 11:1-3")).map((v) => v.text)).toEqual(vs.map((v) => v.text));
  });
  it("keeps psalm superscriptions and footnotes out of verse text but in the layout", () => {
    const ps = loadFromDisk("PSA").chapters[22];
    expect(ps.blocks.some((b) => b.k === "d")).toBe(true);
    const gen = loadFromDisk("GEN").chapters[0];
    expect(gen.notes?.length).toBeGreaterThan(0);
    expect(chapterVerses(gen)[0].text).not.toMatch(/⟦/);
  });
});
