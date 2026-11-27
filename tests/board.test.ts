import { describe, expect, it } from "vitest";
import { BOOKS } from "@/lib/refs";
import { FIRST_TIMELINES } from "@/lib/games";
import { boardsStore, checkBoard, dealBoard, mergeBoards, packBoard, removeBoard, saveBoard, unpackBoard, type Board } from "@/lib/board";

describe("Bible Board", () => {
  it("deals five categories of five questions, each with one right answer among different options", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      const b = dealBoard(seed);
      expect(b.cats).toHaveLength(5);
      for (const c of b.cats) {
        expect(c.qs, c.name).toHaveLength(5);
        for (const q of c.qs) {
          expect(q.q.length, c.name).toBeGreaterThan(5);
          expect(new Set(q.options).size, `${c.name}: ${q.options.join(" | ")}`).toBe(q.options.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
        }
      }
    }
    expect(JSON.stringify(dealBoard("same").cats)).toBe(JSON.stringify(dealBoard("same").cats));
    expect(JSON.stringify(dealBoard("one").cats)).not.toBe(JSON.stringify(dealBoard("two").cats));
  });
  it("gets the facts right: the next book, and the event the story tells first", () => {
    const order = new Map(BOOKS.map((b) => [b.name, b.order]));
    for (const seed of ["x", "y", "z"]) {
      const b = dealBoard(seed);
      for (const q of b.cats.find((c) => c.name === "Books of the Bible")!.qs) {
        const from = q.q.match(/after (.+)\?$/)![1];
        expect(order.get(q.options[q.answer]), q.q).toBe(order.get(from)! + 1);
      }
      for (const q of b.cats.find((c) => c.name === "Which came first?")!.qs) {
        expect(q.options).toHaveLength(2);
        const t = FIRST_TIMELINES.find((t) => q.options.every((o) => t.entries.some((e) => e.who === o)))!;
        const [i, j] = q.options.map((o) => t.entries.findIndex((e) => e.who === o));
        expect(q.answer, q.options.join(" / ")).toBe(i < j ? 0 : 1);
      }
      for (const q of b.cats.find((c) => c.name === "Which book?")!.qs) expect(q.quote && q.quote.startsWith(q.options[q.answer]), `${q.quote} → ${q.options[q.answer]}`).toBe(true);
    }
  });
  it("puts the right answer in different places", () => {
    const spots = new Set(dealBoard("spots").cats.flatMap((c) => c.qs.map((q) => q.answer)));
    expect(spots.size).toBeGreaterThanOrEqual(3);
  });
  it("checks a board from the Study Guide or a link, and says what's wrong", () => {
    const good = { title: "Ruth", cats: Array.from({ length: 5 }, (_, i) => ({ name: `Cat ${i}`, qs: Array.from({ length: 5 }, (_, k) => ({ q: `Question ${i}.${k}?`, options: ["Yes", "No", "Maybe"], answer: k % 3, ref: "Ruth 1:16" })) })) };
    expect("board" in checkBoard(good)).toBe(true);
    const bad = checkBoard({ ...good, cats: good.cats.slice(0, 4) });
    expect("problems" in bad && bad.problems.join(" ")).toMatch(/5 categories/);
    const wrongRef = checkBoard({ ...good, cats: [{ ...good.cats[0], qs: [{ ...good.cats[0].qs[0], ref: "Hezekiah 4:4" }, ...good.cats[0].qs.slice(1)] }, ...good.cats.slice(1)] });
    expect("problems" in wrongRef && wrongRef.problems.join(" ")).toMatch(/unknown reference/);
    const dup = checkBoard({ ...good, cats: [{ ...good.cats[0], qs: [{ ...good.cats[0].qs[0], options: ["A", "a"] }, ...good.cats[0].qs.slice(1)] }, ...good.cats.slice(1)] });
    expect("problems" in dup).toBe(true);
  });
  it("packs a board into a link and unpacks the same board", async () => {
    const b = dealBoard("share");
    const code = await packBoard(b);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(6000);
    const back = (await unpackBoard(code)) as Board;
    expect(back.shared).toBe(true);
    expect(back.cats).toEqual(b.cats);
    expect(await unpackBoard("not-a-board")).toBeNull();
  });
  it("combines this device's boards with the account's on sign-in, keeping the newer copy", () => {
    const a = { ...dealBoard("m1"), id: "board_a", title: "A", createdAt: 100 };
    const b = { ...dealBoard("m2"), id: "board_b", title: "B", createdAt: 200 };
    const aNewer = { ...a, title: "A, edited", createdAt: 300 };
    const m = mergeBoards({ boards: [a] }, { boards: [b, aNewer] });
    expect(m.boards.map((x) => x.title)).toEqual(["A, edited", "B"]);
    expect(mergeBoards({ boards: [a] }, null).boards).toEqual([a]);
    expect(mergeBoards({ boards: [] }, { boards: Array.from({ length: 40 }, (_, i) => ({ ...a, id: `b${i}`, createdAt: i })) }).boards).toHaveLength(30);
  });
  it("saves a board once, and removes it", () => {
    boardsStore.reset();
    const kept = saveBoard(dealBoard("keep"));
    expect(kept.id.startsWith("board_")).toBe(true);
    saveBoard(kept);
    expect(boardsStore.get().boards).toHaveLength(1);
    removeBoard(kept.id);
    expect(boardsStore.get().boards).toHaveLength(0);
  });
});
