// Huddle quizzes: ready-made sets built from the app's passage-linked questions (src/content/practice.ts), and the
// quizzes the Study Guide writes (kept on this device in `quizzesStore`). Every question names its passage.
import { createStore } from "@/lib/store";
import { formatRef, parseRef } from "@/lib/refs";
import { QUESTIONS, shuffled, type Question } from "./practice";

export interface QuizQuestion { text: string; options: string[]; answer: number; ref: string; time: number }
export interface QuizSet { id: string; title: string; blurb: string; cover: string; questions: QuizQuestion[]; byGuide?: boolean; createdAt?: number }

/** a practice question as a quiz question: the options shuffled the same way every time (the bank lists the right one first) */
const toQuiz = (q: Question): QuizQuestion => {
  const opts = q.options!.map((text, i) => ({ text, right: i === q.answer }));
  const mixed = shuffled(opts, q.id);
  return { text: q.prompt, options: mixed.map((o) => o.text), answer: mixed.findIndex((o) => o.right), ref: formatRef(q.ref), time: 20 };
};
const CHOICE = QUESTIONS.filter((q) => q.type === "choice" && q.options && q.answer !== undefined);
const pick = (topics: string[], max = 12) => CHOICE.filter((q) => topics.includes(q.topic)).slice(0, max).map(toQuiz);
const OT = ["Genesis", "Exodus", "Numbers", "Deuteronomy", "Joshua", "Ruth", "1 Samuel", "2 Kings", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Jonah", "Micah", "Malachi"];
const NT_LETTERS = ["Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "2 Timothy", "Hebrews", "James", "1 Peter", "1 John", "Revelation"];

export const QUIZ_TEMPLATES: QuizSet[] = [
  { id: "hebrews-11", title: "By faith", blurb: "Hebrews 11 and the people it remembers.", cover: "HEB", questions: pick(["Hebrews 11", "Hebrews"]) },
  { id: "genesis", title: "In the beginning", blurb: "Creation, Abraham and the first families.", cover: "GEN", questions: pick(["Genesis"]) },
  { id: "gospels", title: "The Gospels", blurb: "Jesus in Matthew, Mark, Luke and John.", cover: "JHN", questions: pick(["Matthew", "Mark", "Luke", "John"]) },
  { id: "psalms-wisdom", title: "Psalms & wisdom", blurb: "Psalms, Proverbs, Job and Ecclesiastes.", cover: "PSA", questions: pick(["Psalms", "Proverbs", "Job", "Ecclesiastes"]) },
  { id: "acts-letters", title: "The early church", blurb: "Acts and the letters to the churches.", cover: "ACT", questions: pick(["Acts", ...NT_LETTERS]) },
  { id: "old-testament", title: "Old Testament tour", blurb: "One question from book after book.", cover: "ISA", questions: [...new Map(CHOICE.filter((q) => OT.includes(q.topic)).map((q) => [q.topic, q])).values()].slice(0, 12).map(toQuiz) },
  { id: "mixed", title: "Mixed bag", blurb: "Ten from all over the Bible.", cover: "MAT", questions: shuffled(CHOICE, "huddle-mixed").slice(0, 10).map(toQuiz) },
].filter((s) => s.questions.length >= 3);

/** quizzes the Study Guide made for this person */
export const quizzesStore = createStore<{ quizzes: QuizSet[] }>("quizzes", () => ({ quizzes: [] }), (raw) => {
  const r = raw as { quizzes?: unknown };
  return { quizzes: Array.isArray(r?.quizzes) ? (r.quizzes as QuizSet[]) : [] };
});
export const findQuiz = (id: string) => QUIZ_TEMPLATES.find((q) => q.id === id) ?? quizzesStore.get().quizzes.find((q) => q.id === id);

/** the book (its cover id, e.g. "RUT") a passage like "Ruth 1:16" is in */
export const bookOf = (ref: string): string | null => { const r = parseRef(ref); return r.ok ? r.ref.book : null; };
/** the cover for a quiz: the book most of its questions come from (so a Study Guide quiz on Ruth shows Ruth), else its own */
export function quizCover(set: Pick<QuizSet, "cover" | "questions" | "byGuide">): string {
  if (!set.byGuide) return set.cover;
  const n = new Map<string, number>();
  for (const q of set.questions) { const b = bookOf(q.ref); if (b) n.set(b, (n.get(b) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? set.cover;
}
