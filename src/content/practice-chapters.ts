// Chapter recall: two questions for every chapter of every book with more than one chapter, made from the chapter
// titles and summaries (src/data/chapter-titles.json, the same ones the Reader shows). "What happens in Genesis 4?"
// offers the titles of the chapters around it; "Which chapter is this?" offers the chapter numbers around it — so the
// wrong answers are always close, never far-fetched. "Sequence" puts a book's chapter titles in order, four at a time.
// The one-chapter books have their own written questions.
import titlesJson from "@/data/chapter-titles.json";
import { BOOKS, DEFAULT_EDITION } from "@/lib/refs";
import type { Question } from "./practice";

type Titles = Record<string, [string, string][]>;
const TITLES = titlesJson as unknown as Titles;

/** the chapters nearest to n (n±1, n±2, …), up to `count`, in a book of `total` chapters */
function near(n: number, total: number, count: number, ok: (m: number) => boolean): number[] {
  const out: number[] = [];
  for (let d = 1; out.length < count && (n - d >= 1 || n + d <= total); d++) {
    for (const m of [n + d, n - d]) if (m >= 1 && m <= total && ok(m) && out.length < count) out.push(m);
  }
  return out;
}

function build(): Question[] {
  const out: Question[] = [];
  for (const b of BOOKS) {
    const list = TITLES[b.id];
    if (!list || b.chapters < 2) continue;
    list.forEach(([title, summary], idx) => {
      const ch = idx + 1;
      const ref = { book: b.id, ch, ed: DEFAULT_EDITION };
      const name = `${b.name} ${ch}`;
      // the titles of nearby chapters, skipping any that read the same
      const seen = new Set([title.toLowerCase()]);
      const others = near(ch, list.length, 3, (m) => { const t = list[m - 1]?.[0]; if (!t || seen.has(t.toLowerCase())) return false; seen.add(t.toLowerCase()); return true; });
      if (others.length) {
        out.push({ id: `ch-${b.id}-${ch}-what`, type: "choice", kind: "Chapter", topic: b.name, ref, prompt: `What happens in ${name}?`,
          options: [title, ...others.map((m) => list[m - 1][0])], answer: 0, explanation: `${name}, “${title}”: ${summary}` });
      }
      const nums = near(ch, list.length, 3, () => true);
      out.push({ id: `ch-${b.id}-${ch}-where`, type: "choice", kind: "Chapter", topic: b.name, ref, prompt: `Which chapter of ${b.name} is this? “${summary}”`,
        options: [name, ...nums.map((m) => `${b.name} ${m}`)], answer: 0, explanation: `This is ${name}, “${title}”.` });
    });
    // Sequence: the book's chapters four at a time (a short book's three together) — put their titles in order
    for (let s0 = 1; list.length >= 3 && s0 <= list.length; s0 += 4) {
      const s = Math.min(s0, list.length - 2), e = Math.min(s + 3, list.length); // the last group overlaps rather than shrinking below three
      const span = list.slice(s - 1, e);
      if (new Set(span.map(([t]) => t.toLowerCase())).size !== span.length) continue;
      out.push({ id: `ch-${b.id}-seq-${s}`, type: "order", kind: "Sequence", topic: b.name, ref: { book: b.id, ch: s, ch2: e, ed: DEFAULT_EDITION },
        prompt: `Put these chapters of ${b.name} in order, ${b.name} ${s} first.`, items: span.map(([t]) => t),
        explanation: span.map(([t], k) => `${b.name} ${s + k}: “${t}”`).join(" · ") });
    }
  }
  return out;
}

export const CHAPTER_QUESTIONS: Question[] = build();
