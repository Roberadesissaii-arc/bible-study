import { describe, expect, it } from "vitest";
import { BOOK_ROUNDS, fresh, markSeen, seenOf, verseKey, FIRST_ROUNDS, FIRST_TIMELINES, VERSE_POOL, WHICH_ROUNDS, firstRounds, whichRounds, WHO_PEOPLE, WHO_ROUNDS, bookRounds, cluesFor, gamesStore, isNextTile, maskName, nameWords, recordGame, sectionOf, tilesFor, verseRounds, whoPoints, whoRounds } from "@/lib/games";

describe("Who am I?", () => {
  it("has four clues for every person, and no clue gives away their name", () => {
    expect(WHO_PEOPLE.length).toBeGreaterThan(40);
    for (const c of WHO_PEOPLE) {
      const clues = cluesFor(c);
      expect(clues, c.id).toHaveLength(4);
      for (const t of clues) for (const w of nameWords(c.name)) expect(new RegExp(`\\b${w}\\b`, "i").test(t), `${c.id}: “${t}”`).toBe(false);
    }
  });
  it("masks a name but keeps the other names in a clue", () => {
    expect(maskName("David, son of Jesse; David was king", "David")).toBe("—, son of Jesse; — was king");
    expect(maskName("Israel's first king", "King Saul")).toBe("Israel's first king");
  });
  it("deals eight different people, each with three other faces from the same testament", () => {
    const r = whoRounds("seed-1");
    expect(r).toHaveLength(WHO_ROUNDS);
    expect(new Set(r.map((x) => x.person.id)).size).toBe(WHO_ROUNDS);
    for (const x of r) {
      expect(x.options).toHaveLength(4);
      expect(new Set(x.options.map((o) => o.id)).size).toBe(4);
      expect(x.options.some((o) => o.id === x.person.id)).toBe(true);
      expect(x.options.every((o) => o.testament === x.person.testament)).toBe(true);
    }
    expect(whoRounds("seed-1").map((x) => x.person.id)).toEqual(r.map((x) => x.person.id));
  });
  it("keeps the authored capitals and ends each clue once", () => {
    const ruth = WHO_PEOPLE.find((c) => c.id === "ruth");
    if (ruth) for (const t of cluesFor(ruth)) expect(t, t).not.toMatch(/\.\.|\?\.|”\./);
    for (const c of WHO_PEOPLE) expect(cluesFor(c)[2], c.id).toMatch(/^My family: [A-Z“"—]/);
  });
  it("scores fewer clues higher", () => {
    expect([1, 2, 3, 4].map(whoPoints)).toEqual([400, 300, 200, 100]);
  });
});

describe("Verse Builder", () => {
  it("uses short passages (one or two verses)", () => {
    expect(VERSE_POOL.length).toBeGreaterThanOrEqual(10);
    for (const r of VERSE_POOL) expect((r.v2 ?? r.v1 ?? 0) - (r.v1 ?? 0)).toBeLessThanOrEqual(1);
    expect(new Set(verseRounds("x").map((r) => `${r.book}${r.ch}:${r.v1}`)).size).toBe(5);
  });
  it("cuts a verse into at most ten tiles of whole words that read back as the verse", () => {
    const text = "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.";
    const t = tilesFor(text);
    expect(t.length).toBeLessThanOrEqual(10);
    expect(t.join(" ")).toBe(text);
    expect(tilesFor("Jesus wept.")).toEqual(["Jesus", "wept."]);
    expect(isNextTile(t, 0, t[0])).toBe(true);
    expect(isNextTile(t, 0, t[1])).toBe(false);
  });
});

describe("Books in Order", () => {
  it("deals five books per round, in canonical order, shown mixed up", () => {
    const r = bookRounds("b");
    expect(r).toHaveLength(BOOK_ROUNDS);
    for (const x of r) {
      expect(x.books).toHaveLength(5);
      expect(x.books.map((b) => b.order)).toEqual([...x.books].map((b) => b.order).sort((a, b) => a - b));
      expect([...x.shown].sort((a, b) => a.order - b.order)).toEqual(x.books);
      for (const b of x.books) expect(sectionOf(b)).not.toBe("");
      // the heading names exactly the parts the five books come from (Esther and Isaiah aren't "Poetry & Wisdom")
      expect(x.parts).toEqual([...new Set(x.books.map(sectionOf))]);
    }
  });
});

describe("Which Book?", () => {
  it("deals six verses from six books, each with three other books of its testament", () => {
    const r = whichRounds("w");
    expect(r).toHaveLength(WHICH_ROUNDS);
    expect(new Set(r.map((x) => x.book.id)).size).toBe(WHICH_ROUNDS);
    for (const x of r) {
      expect(x.ref.book).toBe(x.book.id);
      expect(new Set(x.options.map((b) => b.id)).size).toBe(4);
      expect(x.options.filter((b) => b.id === x.book.id)).toHaveLength(1);
      expect(x.options.every((b) => b.testament === x.book.testament)).toBe(true);
    }
    expect(whichRounds("w").map((x) => x.ref)).toEqual(r.map((x) => x.ref));
  });
});

describe("Which came first?", () => {
  it("pairs two events of one timeline, the earlier one marked first, with no event twice", () => {
    expect(FIRST_TIMELINES.some((t) => t.id === "heb11")).toBe(false);
    for (const seed of ["a", "b", "c"]) {
      const r = firstRounds(seed);
      expect(r).toHaveLength(FIRST_ROUNDS);
      const names = r.flatMap((x) => x.shown.map((e) => e.who));
      expect(new Set(names).size).toBe(names.length);
      for (const x of r) {
        const t = FIRST_TIMELINES.find((t) => t.title === x.timeline)!;
        const [i, j] = x.shown.map((e) => t.entries.findIndex((y) => y.id === e.id));
        expect(i).toBeGreaterThanOrEqual(0); expect(j).toBeGreaterThanOrEqual(0);
        expect(Math.abs(i - j)).toBeGreaterThanOrEqual(2);
        expect(x.first.id).toBe(t.entries[Math.min(i, j)].id);
      }
    }
  });
  it("puts the earlier event on either side, about half the time each", () => {
    let left = 0, n = 0;
    for (let s = 0; s < 200; s++) for (const r of firstRounds(`s${s}`)) { n++; if (r.shown[0].id === r.first.id) left++; }
    expect(left / n).toBeGreaterThan(0.4);
    expect(left / n).toBeLessThan(0.6);
  });
});

describe("best scores", () => {
  it("keeps the best score and counts plays", () => {
    gamesStore.reset();
    expect(recordGame("who", 1200)).toBe(true);
    expect(recordGame("who", 800)).toBe(false);
    expect(gamesStore.get().best.who).toBe(1200);
    expect(gamesStore.get().plays.who).toBe(2);
  });
});

describe("a fresh game every time", () => {
  it("has a large verse pool, every reference real in the WEB text", async () => {
    const { GAME_VERSES } = await import("@/content/game-verses");
    const { readFileSync } = await import("node:fs");
    expect(GAME_VERSES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(GAME_VERSES.map(verseKey)).size).toBe(GAME_VERSES.length);
    expect(new Set(GAME_VERSES.map((r) => r.book)).size).toBe(66);
    const cache: Record<string, { chapters: { n: number; blocks: { s?: { v: number }[] }[] }[] }> = {};
    for (const r of GAME_VERSES) {
      const book = (cache[r.book] ??= JSON.parse(readFileSync(`public/data/web/${r.book}.json`, "utf8")));
      const ch = book.chapters.find((c) => c.n === r.ch);
      const verses = new Set(ch?.blocks.flatMap((b) => (b.s ?? []).map((s) => s.v)));
      for (let v = r.v1!; v <= (r.v2 ?? r.v1!); v++) expect(verses.has(v), `${verseKey(r)} v${v}`).toBe(true);
    }
  });
  it("puts what was dealt lately at the back, the longest-unseen first", () => {
    const out = fresh(["a", "b", "c", "d"], "s", (x) => x, ["c", "a"]);
    expect(out.slice(0, 2).sort()).toEqual(["b", "d"]);
    expect(out.slice(2)).toEqual(["c", "a"]);
  });
  it("deals other people, verses and events in the next game", () => {
    const a = whoRounds("one").map((x) => x.person.id);
    const b = whoRounds("two", undefined, a).map((x) => x.person.id);
    expect(b.filter((id) => a.includes(id))).toEqual([]);
    const v1 = verseRounds("one").map(verseKey);
    expect(verseRounds("two", undefined, v1).map(verseKey).filter((k) => v1.includes(k))).toEqual([]);
    const w1 = whichRounds("one").map((x) => verseKey(x.ref));
    expect(whichRounds("two", undefined, w1).map((x) => verseKey(x.ref)).filter((k) => w1.includes(k))).toEqual([]);
    const f1 = firstRounds("one").flatMap((x) => x.shown.map((e) => e.who));
    const f2 = firstRounds("two", undefined, f1).flatMap((x) => x.shown.map((e) => e.who));
    expect(f2.filter((k) => f1.includes(k)).length).toBeLessThanOrEqual(2);
    const s = bookRounds("one").map((x) => x.span);
    expect(new Set(s).size).toBe(Math.min(BOOK_ROUNDS, s.length));
  });
  it("remembers what was dealt on this device, at most 150 per game", () => {
    markSeen("verse", ["x1", "x2"]);
    markSeen("verse", ["x1"]);
    expect(seenOf("verse").slice(-2)).toEqual(["x2", "x1"]);
    markSeen("verse", Array.from({ length: 200 }, (_, i) => `k${i}`));
    expect(seenOf("verse")).toHaveLength(150);
  });
});
