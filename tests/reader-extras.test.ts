import { beforeAll, describe, expect, it } from "vitest";
import { AUTHORS } from "@/content/authors";
import { CHARACTERS } from "@/content/characters";
import { namesFor, splitNames } from "@/content/names";
import { getPassage } from "@/lib/corpus";
import { BOOKS } from "@/lib/refs";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());
const ids = (book: string, ch: number, text: string) => splitNames(text, namesFor(book, ch)).filter((x) => typeof x !== "string").map((x) => (x as { id: string }).id);

describe("who wrote each book", () => {
  it("covers all 66 books with real passages and known people", async () => {
    for (const b of BOOKS) {
      const a = AUTHORS[b.id];
      expect(a, b.id).toBeTruthy();
      if (a.ref) expect((await getPassage(a.ref)).length, b.id).toBeGreaterThan(0);
      if (a.person) expect(CHARACTERS.some((c) => c.id === a.person), a.person).toBe(true);
    }
  });
});

describe("names in the text", () => {
  it("links clear names and leaves ambiguous ones alone", () => {
    expect(ids("2TH", 1, "Paul, Silvanus, and Timothy")).toEqual(["paul"]);
    expect(ids("ACT", 9, "But Saul, still breathing threats")).toEqual(["paul"]);
    expect(ids("1SA", 9, "Saul the son of Kish")).toEqual(["saul"]);
    expect(ids("GEN", 27, "Isaac called Esau his elder son")).toEqual(["isaac", "esau"]);
    expect(ids("LUK", 1, "the virgin’s name was Mary")).toEqual(["mary"]);
    expect(ids("JHN", 11, "Mary and her sister Martha")).toEqual(["martha"]);
    expect(ids("2KI", 17, "Judah also didn’t keep the commandments")).toEqual([]);
    expect(ids("MAT", 1, "Joseph, the husband of Mary")).toEqual(["mary"]);
    expect(ids("GEN", 18, "Abraham’s tent")).toEqual(["abraham"]);
    expect(ids("GEN", 4, "Abelard")).toEqual([]);
  });
});
