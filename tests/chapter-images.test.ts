// Every chapter picture the Reader points at must exist (with its thumbnail when painted).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHAPTER_IMAGES, chapterImage } from "@/content/chapter-images";
import { BOOKS } from "@/lib/refs";

const pub = join(__dirname, "..", "public");
describe("chapter pictures", () => {
  it("exist on disk", () => { for (const p of CHAPTER_IMAGES) expect(existsSync(join(pub, p)), p).toBe(true); });
  it("assigns distinct artwork to every Bible chapter", () => {
    const paths = new Set<string>();
    for (const book of BOOKS) {
      for (let chapter = 1; chapter <= book.chapters; chapter++) {
        const path = chapterImage(book.id, chapter);
        if (!path) throw new Error(`Missing artwork for ${book.name} ${chapter}`);
        expect(paths.has(path), path).toBe(false);
        paths.add(path);
      }
    }
  });
  it("uses the Daniel reader illustrations and includes their thumbnails", () => {
    for (let chapter = 1; chapter <= 12; chapter++) {
      const file = `DAN-${chapter}-reader.webp`;
      expect(chapterImage("DAN", chapter)).toBe(`/chapters/${file}`);
      expect(existsSync(join(pub, "chapters", "thumb", file)), file).toBe(true);
    }
  });
  it.each([
    ["EXO", 40], ["LEV", 27], ["NUM", 36], ["DEU", 34], ["JDG", 21],
    ["2SA", 24], ["1KI", 22], ["2KI", 25], ["1CH", 29], ["2CH", 36],
    ["EZR", 10], ["NEH", 13], ["EST", 10], ["JOB", 42], ["ECC", 12],
    ["JOL", 3], ["AMO", 9], ["JON", 4], ["MIC", 7], ["NAM", 3], ["HAB", 3], ["ZEP", 3],
    ["JER", 52], ["ZEC", 14], ["MAL", 4],
    ["1CO", 16], ["2CO", 13], ["GAL", 6], ["EPH", 6], ["PHP", 4],
    ["COL", 4], ["1TH", 5], ["2TH", 3], ["TIT", 3],
    ["MAT", 28], ["LUK", 24], ["JHN", 21], ["ACT", 28], ["HEB", 13],
    ["1PE", 5], ["2PE", 3], ["1TI", 6], ["2TI", 4],
    ["PSA", 150], ["LAM", 5], ["JAS", 5],
  ] as const)(
    "every chapter of %s uses chapter art with a matching thumbnail",
    (book, chapters) => {
      for (let chapter = 1; chapter <= chapters; chapter++) {
        const base = `/chapters/${book}-${chapter}`;
        const path = chapterImage(book, chapter) ?? "";
        expect([`${base}.webp`, `${base}-reader.webp`]).toContain(path);
        expect(existsSync(join(pub, path.replace("/chapters/", "/chapters/thumb/")))).toBe(true);
      }
    },
  );
  it.each([["HAG", 1], ["HAG", 2], ["OBA", 1], ["PHM", 1], ["2TH", 2], ["TIT", 2]] as const)("%s %i uses the updated Reader art and thumbnail", (book, chapter) => {
    const file = `${book}-${chapter}-reader.webp`;
    expect(chapterImage(book, chapter)).toBe(`/chapters/${file}`);
    expect(existsSync(join(pub, `/chapters/thumb/${file}`))).toBe(true);
  });
  it("returns no chapter art for a chapter number outside the book", () => expect(chapterImage("1TH", 6)).toBeNull());
});
