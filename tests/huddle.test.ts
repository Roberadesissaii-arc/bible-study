// Huddle quizzes: the ready-made sets keep their right answers after shuffling, and the Study Guide's quizzes are checked.
import { beforeEach, describe, expect, it } from "vitest";
import { QUESTIONS } from "@/content/practice";
import { QUIZ_TEMPLATES, quizzesStore } from "@/content/quizzes";
import { parseRef } from "@/lib/refs";
import { reloadAllStores } from "@/lib/store";
import { seedAll } from "./helpers";

beforeEach(() => { localStorage.clear(); reloadAllStores(); seedAll(); });

describe("ready-made Huddle quizzes", () => {
  it("every set has 3–30 questions with 2–4 options, a valid answer and a real passage", () => {
    expect(QUIZ_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    for (const s of QUIZ_TEMPLATES) {
      expect(s.questions.length).toBeGreaterThanOrEqual(3);
      expect(s.questions.length).toBeLessThanOrEqual(30);
      for (const q of s.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options.length).toBeLessThanOrEqual(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(parseRef(q.ref).ok).toBe(true);
      }
    }
  });
  it("shuffling keeps the right answer pointing at the option the question bank marks correct", () => {
    for (const s of QUIZ_TEMPLATES) for (const q of s.questions) {
      const src = QUESTIONS.find((x) => x.prompt === q.text)!;
      expect(q.options[q.answer]).toBe(src.options![src.answer!]);
    }
  });
  it("the right answer isn't always in the same place", () => {
    const places = new Set(QUIZ_TEMPLATES.flatMap((s) => s.questions.map((q) => q.answer)));
    expect(places.size).toBeGreaterThanOrEqual(3);
  });
});

describe("the Study Guide's quizzes", () => {
  const ctx = { navigate: () => {} };
  it("saves valid questions, skips broken ones, and opens Huddle on it", async () => {
    const { runTool } = await import("@/lib/guide/run");
    let went = "";
    const out = await runTool("create_quiz", JSON.stringify({ title: "Ruth and Boaz", blurb: "A short quiz", questions: [
      { question: "Where was Ruth from?", options: ["Moab", "Egypt", "Edom"], answer: 0, ref: "Ruth 1:4" },
      { question: "Whose field did Ruth glean in?", options: ["Boaz", "Elimelech", "Mahlon", "Obed"], answer: 0, ref: "Ruth 2:3" },
      { question: "Who said 'your people will be my people'?", options: ["Orpah", "Ruth", "Naomi"], answer: 1, ref: "Ruth 1:16" },
      { question: "Broken: answer out of range", options: ["a", "b"], answer: 5, ref: "Ruth 1:1" },
      { question: "Broken: no real passage", options: ["a", "b", "c"], answer: 0, ref: "Hezekiah 3:4" },
      { question: "Broken: the same option twice", options: ["Moab", "moab", "Edom"], answer: 0, ref: "Ruth 1:4" },
    ] }), { navigate: (to: string) => { went = to; } });
    expect(out.ok).toBe(true);
    const saved = quizzesStore.get().quizzes[0];
    expect(saved.title).toBe("Ruth and Boaz");
    expect(saved.questions).toHaveLength(3);
    expect(saved.byGuide).toBe(true);
    expect(went).toBe(`/practice?tab=huddle&quiz=${saved.id}`);
    expect(out.result).toMatch(/Skipped question 4, 5 \(reference “Hezekiah 3:4”\), 6/);
  });
  it("refuses a quiz with too few valid questions", async () => {
    const { runTool } = await import("@/lib/guide/run");
    const out = await runTool("create_quiz", JSON.stringify({ title: "Too short", questions: [{ question: "Q", options: ["a", "b"], answer: 0, ref: "John 3:16" }] }), ctx);
    expect(out.ok).toBe(false);
    expect(quizzesStore.get().quizzes).toHaveLength(0);
  });
});
