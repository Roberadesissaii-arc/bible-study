// Every chapter picture the Reader points at must exist (with its thumbnail when painted).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHAPTER_IMAGES, chapterImage } from "@/content/chapter-images";

const pub = join(__dirname, "..", "public");
describe("chapter pictures", () => {
  it("exist on disk", () => { for (const p of CHAPTER_IMAGES) expect(existsSync(join(pub, p)), p).toBe(true); });
  it("every chapter of Daniel has its own picture", () => { for (let c = 1; c <= 12; c++) expect(chapterImage("DAN", c), `Daniel ${c}`).toBeTruthy(); });
  it("other chapters fall back to the book cover", () => expect(chapterImage("EXO", 1)).toBeNull());
});
