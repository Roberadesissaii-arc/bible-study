import { describe, expect, it } from "vitest";
import { RIDDLES } from "@/content/emoji-riddles";
import { CHARACTERS } from "@/content/characters";
import { BOOKS, chapterVerseCount, getBook, parseRef } from "@/lib/refs";
import { EMOJI_ROUNDS, emojiOptions, emojiPoints, emojiRounds, emojiTiles, riddleAnswer, riddleTestament } from "@/lib/games";

describe("Emoji Riddles", () => {
  it("has well over a hundred riddles across people, books, places and stories", () => {
    expect(RIDDLES.length).toBeGreaterThanOrEqual(150);
    for (const k of ["person", "book", "place", "story"]) expect(RIDDLES.filter((r) => r.kind === k).length, k).toBeGreaterThanOrEqual(20);
  });
  it("gives every riddle its own id, its own emoji, a passage that parses and a clue", () => {
    expect(new Set(RIDDLES.map((r) => r.id)).size).toBe(RIDDLES.length);
    expect(new Set(RIDDLES.map((r) => r.emoji)).size).toBe(RIDDLES.length);
    for (const r of RIDDLES) {
      const parsed = parseRef(r.ref);
      if (!parsed.ok) throw new Error(`${r.id}: ${r.ref}`);
      const { book, ch, ch2, v1, v2 } = parsed.ref;
      expect(chapterVerseCount(book, ch), r.id).toBeGreaterThanOrEqual(v1 ?? 1);
      if (v2) expect(chapterVerseCount(book, ch2 ?? ch), r.id).toBeGreaterThanOrEqual(v2);
      expect(r.clue.length, r.id).toBeGreaterThan(10);
      expect(riddleTestament(r), r.id).toBeDefined();
      if (r.book) {
        expect(getBook(r.book), r.id).toBeDefined();
        const p = parseRef(r.ref);
        expect(p.ok && p.ref.book, `${r.id}'s passage is in its book`).toBe(r.book);
      }
      if (r.person) expect(CHARACTERS.some((c) => c.id === r.person), r.id).toBe(true);
    }
  });
  it("never has the same answer twice within a kind", () => {
    for (const k of ["person", "book", "place", "story"]) {
      const answers = RIDDLES.filter((r) => r.kind === k).map(riddleAnswer);
      expect(new Set(answers).size, k).toBe(answers.length);
    }
  });
  it("deals eight riddles, two of each kind, each with four different answers of its kind", () => {
    const r = emojiRounds("e1");
    expect(r).toHaveLength(EMOJI_ROUNDS);
    for (const k of ["person", "book", "place", "story"]) expect(r.filter((x) => x.riddle.kind === k)).toHaveLength(2);
    for (const x of r) {
      expect(new Set(x.options).size).toBe(4);
      expect(x.options).toContain(x.answer);
      const kindAnswers = x.riddle.kind === "book" ? BOOKS.map((b) => b.name) : RIDDLES.filter((q) => q.kind === x.riddle.kind).map(riddleAnswer);
      for (const o of x.options) expect(kindAnswers).toContain(o);
    }
    expect(emojiRounds("e1").map((x) => x.riddle.id)).toEqual(r.map((x) => x.riddle.id));
  });
  it("deals different riddles in the next game", () => {
    const a = emojiRounds("one").map((x) => x.riddle.id);
    const b = emojiRounds("two", undefined, a).map((x) => x.riddle.id);
    expect(b.filter((id) => a.includes(id))).toEqual([]);
  });
  it("deals plausible alternatives for well-known riddles without keying the answer to one letter", () => {
    const cases = [
      ["s-feeding", "The feeding of the four thousand"],
      ["s-feeding-four", "The feeding of the five thousand"],
      ["p-martha", "Mary of Bethany"],
      ["b-1CO", "2 Corinthians"],
    ];
    for (const [id, rival] of cases) {
      const riddle = RIDDLES.find((r) => r.id === id)!;
      const positions = new Set<number>();
      for (let i = 0; i < 24; i++) {
        const options = emojiOptions(riddle, `review:${i}`);
        expect(options, id).toContain(rival);
        positions.add(options.indexOf(riddleAnswer(riddle)));
      }
      expect([...positions].sort()).toEqual([0, 1, 2, 3]);
    }
    const mark = RIDDLES.find((r) => r.id === "b-MRK")!;
    expect(emojiOptions(mark, "gospels").sort()).toEqual(["John", "Luke", "Mark", "Matthew"]);
  });
  it("puts joined people and keycap numbers on single tiles", () => {
    expect(emojiTiles("🚶‍♂️🍞5️⃣🐟2️⃣")).toEqual(["🚶‍♂️", "🍞", "5️⃣", "🐟", "2️⃣"]);
  });
  it("costs 100 for a clue", () => {
    expect([emojiPoints(false), emojiPoints(true)]).toEqual([300, 200]);
  });
});
