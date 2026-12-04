// Every chapter picture the Reader points at must exist (with its thumbnail when painted).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHAPTER_IMAGES, chapterImage } from "@/content/chapter-images";

const pub = join(__dirname, "..", "public");
describe("chapter pictures", () => {
  it("exist on disk", () => { for (const p of CHAPTER_IMAGES) expect(existsSync(join(pub, p)), p).toBe(true); });
  it("every chapter of Daniel has its own picture", () => { for (let c = 1; c <= 12; c++) expect(chapterImage("DAN", c), `Daniel ${c}`).toBeTruthy(); });
  it.each([
    ["EXO", 40], ["LEV", 27], ["NUM", 36], ["DEU", 34], ["JDG", 21],
    ["2SA", 24], ["1KI", 22], ["2KI", 25], ["1CH", 29], ["2CH", 36],
    ["EZR", 10], ["NEH", 13], ["EST", 10], ["JOB", 42], ["ECC", 12],
    ["JOL", 3], ["AMO", 9], ["JON", 4], ["MIC", 7], ["NAM", 3], ["HAB", 3], ["ZEP", 3],
    ["JER", 52], ["ZEC", 14], ["MAL", 4],
    ["MAT", 28], ["LUK", 24], ["JHN", 21], ["ACT", 28], ["HEB", 13],
    ["1PE", 5], ["2PE", 3], ["1TI", 6], ["2TI", 4],
    ["PSA", 150], ["LAM", 5], ["JAS", 5],
  ] as const)(
    "every chapter of %s uses chapter art with a matching thumbnail",
    (book, chapters) => {
      for (let chapter = 1; chapter <= chapters; chapter++) {
        expect(chapterImage(book, chapter)).toBe(`/chapters/${book}-${chapter}.webp`);
        expect(existsSync(join(pub, `/chapters/thumb/${book}-${chapter}.webp`))).toBe(true);
      }
    },
  );
  it.each([["HAG", 1], ["HAG", 2], ["OBA", 1]] as const)("%s %i uses the updated Reader art and thumbnail", (book, chapter) => {
    const file = `${book}-${chapter}-reader.webp`;
    expect(chapterImage(book, chapter)).toBe(`/chapters/${file}`);
    expect(existsSync(join(pub, `/chapters/thumb/${file}`))).toBe(true);
  });
  it("other chapters fall back to the book cover", () => expect(chapterImage("1TH", 1)).toBeNull());
});
