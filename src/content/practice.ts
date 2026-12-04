// Passage-linked practice. Wording-dependent questions are keyed to the WEB edition (ed on each ref),
// and every choice/order question carries `evidence` phrases that tests verify against the corpus.
import { R, type Ref } from "@/lib/refs";
import { MORE_QUESTIONS } from "./practice-more";
import { OT_QUESTIONS } from "./practice-ot";
import { OT2_QUESTIONS } from "./practice-ot2";
import { NT_QUESTIONS } from "./practice-nt";

export type QType = "choice" | "order" | "match" | "reflect";
export interface Question {
  id: string; type: QType; kind: "Observation" | "Sequence" | "Matching" | "Reflection" | "Chapter";
  topic: string; ref: Ref; support?: Ref[]; prompt: string;
  options?: string[]; answer?: number;        // choice
  items?: string[];                            // order (listed in the CORRECT order)
  pairs?: { left: string; right: string }[];   // match
  explanation: string;
  evidence?: string[];                         // phrases that must appear in the cited passage text
}

const c = (id: string, topic: string, ref: string, prompt: string, options: string[], answer: number, explanation: string, evidence: string[], support?: string[]): Question =>
  ({ id, type: "choice", kind: "Observation", topic, ref: R(ref), prompt, options, answer, explanation, evidence, support: support?.map((s) => R(s)) });
const o = (id: string, topic: string, ref: string, prompt: string, items: string[], explanation: string, evidence: string[], support?: string[]): Question =>
  ({ id, type: "order", kind: "Sequence", topic, ref: R(ref), prompt, items, explanation, evidence, support: support?.map((s) => R(s)) });
const m = (id: string, topic: string, ref: string, prompt: string, pairs: { left: string; right: string }[], explanation: string, support: string[]): Question =>
  ({ id, type: "match", kind: "Matching", topic, ref: R(ref), prompt, pairs, explanation, support: support.map((s) => R(s)) });
const r = (id: string, topic: string, ref: string, prompt: string, explanation: string): Question =>
  ({ id, type: "reflect", kind: "Reflection", topic, ref: R(ref), prompt, explanation });

const CORE: Question[] = [
  c("q1", "Hebrews 11", "Hebrews 11:1", "In this verse, faith is the assurance of what?", ["Things hoped for", "Things already seen", "Things earned", "Things remembered"], 0, "The verse says faith is “assurance of things hoped for, proof of things not seen.”", ["things hoped for"]),
  c("q2", "Hebrews 11", "Hebrews 11:3", "By what does this verse say the universe has been framed?", ["The word of God", "The work of angels", "Ancient matter", "A covenant"], 0, "The writer says the universe has been framed by the word of God, so what is seen was not made out of things that are visible.", ["framed by the word of god"], ["Genesis 1:1-3"]),
  c("q3", "Hebrews 11", "Hebrews 11:4", "Which person offered God a more excellent sacrifice than Cain?", ["Abel", "Seth", "Enoch", "Noah"], 0, "Verse 4 names Abel, and says that through his faith he still speaks.", ["abel offered to god a more excellent sacrifice than cain"], ["Genesis 4:3-10"]),
  c("q4", "Hebrews 11", "Hebrews 11:5", "What does verse 5 say about Enoch?", ["He was taken away so that he wouldn’t see death", "He built a ship", "He left Ur", "He blessed his sons"], 0, "Enoch was taken away so that he wouldn’t see death, and he was not found.", ["taken away, so that he wouldn’t see death"], ["Genesis 5:21-24"]),
  c("q5", "Hebrews 11", "Hebrews 11:7", "What did Noah prepare for the saving of his house?", ["A ship", "A tower", "An altar", "A tent"], 0, "In this edition Noah prepared “a ship”; the story behind it is in Genesis 6.", ["prepared a ship"], ["Genesis 6:13-22"]),
  c("q6", "Hebrews 11", "Hebrews 11:8", "When Abraham went out, what did he know about where he was going?", ["He did not know where he went", "He knew the road well", "He had a map from his father", "He knew the name of the city"], 0, "He “went out, not knowing where he went.” The call itself is in Genesis 12:1–4.", ["not knowing where he went"], ["Genesis 12:1-4"]),
  c("q7", "Genesis", "Genesis 12:1", "Where was Abram told to go?", ["To the land that the LORD would show him", "Back to Haran", "Down to Egypt", "To a mountain named by his father"], 0, "God says to go “to the land that I will show you,” not naming it in advance.", ["go to the land that i will show you"], ["Hebrews 11:8-10"]),
  c("q8", "Psalms", "Psalm 23:1", "Complete the line: “The LORD is my shepherd; I shall ___.”", ["lack nothing", "fear nothing", "walk alone", "never doubt"], 0, "This edition reads “I shall lack nothing.”", ["i shall lack nothing"]),
  c("q9", "Psalms", "Psalm 23:2", "Where does the shepherd make me lie down?", ["In green pastures", "On a high mountain", "In a cave", "By a dry riverbed"], 0, "Verse 2 says he makes me lie down in green pastures and leads me beside still waters.", ["makes me lie down in green pastures"]),
  c("q10", "John", "John 3:16", "According to this verse, whom did God give?", ["His only born Son", "An angel", "A prophet", "The law"], 0, "God so loved the world that he gave his only born Son, so that whoever believes in him should not perish. The footnote in the edition explains that “only born” translates a Greek word often rendered “only begotten.”", ["his only born son"]),
  c("q11", "Mark", "Mark 1:14-15", "What does Jesus say is at hand?", ["God’s Kingdom", "The harvest", "Judgment", "The temple"], 0, "He says, “The time is fulfilled, and God’s Kingdom is at hand!”", ["god’s kingdom is at hand"]),
  c("q12", "Mark", "Mark 1:16-18", "What did Simon and Andrew do when Jesus called them?", ["They immediately left their nets and followed him", "They asked him to wait until morning", "They sent their servants instead", "They finished the day’s catch first"], 0, "Verse 18: “Immediately they left their nets, and followed him.”", ["immediately they left their nets"]),
  c("q13", "Genesis", "Genesis 1:3", "What did God say in Genesis 1:3?", ["“Let there be light”", "“Let there be land”", "“Let there be life”", "“Let there be an expanse”"], 0, "On the first day God said, “Let there be light,” and there was light.", ["let there be light"], ["John 1:1-5"]),
  c("q14", "Psalms", "Psalm 1:3", "The one who delights in the LORD’s law is compared to what?", ["A tree planted by the streams of water", "A bird on a branch", "A house on rock", "A lamp on a stand"], 0, "The comparison is “a tree planted by the streams of water, that produces its fruit in its season.”", ["a tree planted by the streams of water"], ["Jeremiah 17:7-8"]),
  c("q15", "Acts", "Acts 16:9", "What did Paul see in the night?", ["A man of Macedonia asking for help", "A light from heaven", "A ship in a storm", "An angel at a gate"], 0, "A man of Macedonia stood begging, “Come over into Macedonia and help us.”", ["a man of macedonia standing"]),
  c("q16", "Acts", "Acts 16:25", "What were Paul and Silas doing about midnight?", ["Praying and singing hymns to God", "Sleeping in the cell", "Preparing a defense", "Writing a letter"], 0, "The text says they were praying and singing hymns to God, and the prisoners were listening.", ["praying and singing hymns to god"]),
  o("q17", "Hebrews 11", "Hebrews 11:4-8", "Put these examples in the order Hebrews 11 gives them.", ["Abel", "Enoch", "Noah", "Abraham"], "The writer moves through Abel (v. 4), Enoch (v. 5), Noah (v. 7), and Abraham (v. 8).", ["abel offered", "enoch was taken away", "noah, being warned", "abraham, when he was called"], ["Genesis 4:3-10"]),
  o("q18", "Acts", "Acts 16:8-12", "Put these places in the order the party travels in Acts 16.", ["Troas", "Samothrace", "Neapolis", "Philippi"], "They came down to Troas, made a straight course to Samothrace, then Neapolis, then Philippi.", ["troas", "samothrace", "neapolis", "philippi"]),
  o("q19", "Mark", "Mark 1:9-20", "Put these events from the start of Mark in order.", ["Jesus is baptized", "Jesus is tempted in the wilderness", "Jesus announces that God’s Kingdom is at hand", "Jesus calls Simon and Andrew"], "Mark moves quickly: baptism (v. 9), testing (vv. 12–13), proclamation (vv. 14–15), then the first calling (vv. 16–18).", ["was baptized by john", "tempted by satan", "god’s kingdom is at hand", "simon and andrew"]),
  m("q20", "Matching", "Hebrews 11:1", "Match each phrase to the passage it comes from.", [
    { left: "“Now faith is assurance of things hoped for”", right: "Hebrews 11:1" }, { left: "“The LORD is my shepherd”", right: "Psalm 23:1" },
    { left: "“For God so loved the world”", right: "John 3:16" }, { left: "“Let there be light”", right: "Genesis 1:3" },
  ], "Each phrase is the opening or best-known line of its verse.", ["Psalm 23:1", "John 3:16", "Genesis 1:3"]),
  m("q21", "Matching", "Hebrews 11:4-8", "Hebrews 11 retells earlier stories. Match each person to the Genesis chapter where the story begins.", [
    { left: "Abel", right: "Genesis 4" }, { left: "Enoch", right: "Genesis 5" }, { left: "Noah", right: "Genesis 6" }, { left: "Abraham’s call", right: "Genesis 12" },
  ], "Abel’s offering is in Genesis 4, Enoch’s walk in chapter 5, Noah’s warning in chapter 6, and Abraham’s call in chapter 12.", ["Genesis 4:3-10", "Genesis 5:21-24", "Genesis 6:13-22", "Genesis 12:1-4"]),
  r("q22", "Hebrews 11", "Hebrews 11:8-10", "Write a few lines about a time you had to act before you could see the whole path. What helped you keep going? (Private; not graded.)", "There is no right answer to a reflection. These are saved on this device only."),
  r("q23", "Psalms", "Psalm 23", "Which line of Psalm 23 is hardest for you to pray today, and why? (Private; not graded.)", "Reflections are private writing and are not scored."),
  r("q24", "Mark", "Mark 1:16-20", "What would “immediately” cost you if you heard the same invitation today? (Private; not graded.)", "Reflections are private writing and are not scored."),
];
export const QUESTIONS: Question[] = [...CORE, ...MORE_QUESTIONS, ...OT_QUESTIONS, ...OT2_QUESTIONS, ...NT_QUESTIONS];
export const getQuestion = (id: string) => QUESTIONS.find((q) => q.id === id);
export const GRADED = QUESTIONS.filter((q) => q.type !== "reflect");

/** A plain random shuffle (a new order every time). */
export function randomOrder<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * A fresh round: a few you missed before (so they come back), then ones you haven't tried, then the rest — each group
 * in a new random order every time — and the round itself mixed up.
 */
export function pickRound(pool: Question[], attempts: Record<string, { correct: boolean | null } | undefined>, size = 10): Question[] {
  const missed = randomOrder(pool.filter((q) => attempts[q.id]?.correct === false));
  const fresh = randomOrder(pool.filter((q) => !attempts[q.id]));
  const done = randomOrder(pool.filter((q) => attempts[q.id] && attempts[q.id]!.correct !== false));
  const take = Math.min(3, Math.ceil(size / 3));
  return randomOrder([...missed.slice(0, take), ...fresh, ...done, ...missed.slice(take)].slice(0, size));
}

/** Deterministic shuffle so the "correct order" is never displayed as the starting order. */
export function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const a = items.map((x, i) => ({ x, k: Math.imul(h ^ (i + 1) * 2654435761, 2246822519) >>> 0 }));
  a.sort((p, q) => p.k - q.k);
  const out = a.map((e) => e.x);
  if (items.length > 1 && out.every((v, i) => v === items[i])) out.push(out.shift()!);
  return out;
}
