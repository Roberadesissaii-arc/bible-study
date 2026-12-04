// Every practice question: the written ones (practice.ts and its book files) and the chapter-recall ones made from the
// chapter titles. Loaded only where it's used (the Practice page, and Home after it has drawn), so it stays out of the
// main script.
import { QUESTIONS, randomOrder, type Question } from "./practice";
import { CHAPTER_QUESTIONS } from "./practice-chapters";

export const BANK: Question[] = [...QUESTIONS, ...CHAPTER_QUESTIONS];
export const BANK_GRADED = BANK.filter((q) => q.type !== "reflect");

/** Home's practice queue: up to five you missed, otherwise five you haven't tried, picked at random. */
export function homeQueue(attempts: Record<string, { correct: boolean | null } | undefined>) {
  const missed = BANK_GRADED.filter((q) => attempts[q.id]?.correct === false);
  const from = missed.length ? missed : BANK_GRADED.filter((q) => !attempts[q.id]);
  return { missed: missed.length, list: randomOrder(from).slice(0, 5) };
}
