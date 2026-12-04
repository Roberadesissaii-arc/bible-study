import { describe, expect, it } from "vitest";
import { BANK, BANK_GRADED, homeQueue } from "@/content/practice-bank";
import { CHAPTER_QUESTIONS } from "@/content/practice-chapters";
import { QUESTIONS, pickRound } from "@/content/practice";
import { BOOKS } from "@/lib/refs";

describe("practice question bank", () => {
  it("has written questions on every book of the Bible", () => {
    for (const b of BOOKS) {
      const n = QUESTIONS.filter((q) => q.ref.book === b.id && q.type !== "reflect").length;
      expect(n, `${b.name} has ${n} written questions`).toBeGreaterThanOrEqual(3);
    }
  });

  it("asks about every chapter of every book with more than one chapter", () => {
    for (const b of BOOKS.filter((x) => x.chapters > 1)) {
      for (let ch = 1; ch <= b.chapters; ch++) {
        const n = CHAPTER_QUESTIONS.filter((q) => q.ref.book === b.id && q.ref.ch === ch).length;
        expect(n, `${b.name} ${ch}`).toBeGreaterThanOrEqual(1);
      }
    }
    expect(BANK_GRADED.length).toBeGreaterThan(2500);
  });

  it("has Sequence questions on every book of three chapters or more, covering every chapter", () => {
    for (const b of BOOKS.filter((x) => x.chapters >= 3)) {
      const seq = BANK.filter((q) => q.ref.book === b.id && q.kind === "Sequence");
      expect(seq.length, b.name).toBeGreaterThanOrEqual(1);
      const covered = new Set(seq.filter((q) => q.id.startsWith("ch-")).flatMap((q) => Array.from({ length: q.ref.ch2! - q.ref.ch + 1 }, (_, k) => q.ref.ch + k)));
      if (b.id !== "PSA") expect(covered.size, b.name).toBe(b.chapters); // Psalms skips groups whose titles repeat
      for (const q of seq) expect(new Set(q.items).size, q.id).toBe(q.items!.length);
    }
  });

  it("gives every question its own id", () => {
    const ids = BANK.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("offers distinct choices with a valid answer", () => {
    for (const q of BANK.filter((x) => x.type === "choice")) {
      expect(q.options!.length, q.id).toBeGreaterThanOrEqual(2);
      expect(new Set(q.options!.map((o) => o.toLowerCase())).size, q.id).toBe(q.options!.length);
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.id).toBeLessThan(q.options!.length);
    }
  });

  it("keeps chapter-recall answers close: wrong chapters are within a few of the right one", () => {
    for (const q of CHAPTER_QUESTIONS.filter((x) => x.id.endsWith("-where"))) {
      const nums = q.options!.map((o) => Number(o.split(" ").pop()));
      for (const n of nums) expect(Math.abs(n - q.ref.ch), q.id).toBeLessThanOrEqual(3);
    }
  });
});

describe("practice rounds", () => {
  it("deals ten different questions, and a new set each time", () => {
    const a = pickRound(BANK_GRADED, {});
    const b = pickRound(BANK_GRADED, {});
    expect(a).toHaveLength(10);
    expect(new Set(a.map((q) => q.id)).size).toBe(10);
    expect(a.map((q) => q.id).join()).not.toBe(b.map((q) => q.id).join());
  });

  it("brings back questions you missed", () => {
    const missed = BANK_GRADED.slice(0, 5);
    const attempts = Object.fromEntries(missed.map((q) => [q.id, { correct: false }]));
    const round = pickRound(BANK_GRADED, attempts);
    expect(round.filter((q) => attempts[q.id]).length).toBeGreaterThanOrEqual(3);
  });

  it("deals what there is when a set is small", () => {
    const pool = BANK_GRADED.filter((q) => q.ref.book === "OBA");
    const round = pickRound(pool, {});
    expect(round).toHaveLength(Math.min(10, pool.length));
  });

  it("fills Home's queue with missed questions first", () => {
    const q = BANK_GRADED[0];
    const res = homeQueue({ [q.id]: { correct: false } });
    expect(res.missed).toBe(1);
    expect(res.list.map((x) => x.id)).toEqual([q.id]);
    expect(homeQueue({}).list).toHaveLength(5);
  });
});
