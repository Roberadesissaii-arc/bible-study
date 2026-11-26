// Narrated chapters must be the World English Bible word for word: every verse, in order, nothing added or missing.
import { beforeAll, describe, expect, it } from "vitest";
import { DRAMAS, spokenText } from "@/content/dramas";
import { getPassage } from "@/lib/corpus";
import { BOOKS, R } from "@/lib/refs";
import { seedAll } from "./helpers";

beforeAll(() => seedAll());
const words = (s: string) => s.replace(/⟦\d+⟧/g, " ").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();

describe("narrated chapters", () => {
  for (const d of DRAMAS) it(`${d.id} reads the whole chapter exactly`, async () => {
    const verses = await getPassage(R(`${BOOKS.find((b) => b.id === d.book)!.name} ${d.ch}`));
    const byVerse = new Map<number, string>();
    for (const v of verses) byVerse.set(v.v, `${byVerse.get(v.v) ?? ""} ${v.text}`);
    expect(d.verses.map(([v]) => v)).toEqual([...byVerse.keys()]);
    for (const [v, text] of d.verses) expect(words(spokenText(text)), `verse ${v}`).toBe(words(byVerse.get(v)!));
    expect(d.scenes[0].from).toBe(1);
    expect(d.scenes[d.scenes.length - 1].to).toBe(Math.max(...byVerse.keys()));
  });
});
