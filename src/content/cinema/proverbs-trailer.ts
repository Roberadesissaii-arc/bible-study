// The Big Picture — Proverbs, "The Way of Wisdom" (v1, 28 Nov 2026; owner: "create for all of the books"). Wisdom calls
// in the street → The beginning of wisdom → Wisdom beside God at creation → Quick-cut sayings → Keep your heart → A
// worthy woman. Wisdom speaks as a woman, as the book pictures her (1:20–33, 8–9). Every Scripture line is word for
// word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the passages they
// reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, S, bedSound, closing, env, motif, mus, opening, sc } from "./trailer-kit";

const PROVERBS_SOUNDS = [
  motif("mus-pro-motif", 60, "Proverbs", "0–15 s: a bright, inviting melody on lute and flute, like a voice calling across a busy square (wisdom calls). 15–30 s: deep and reverent, sustained strings and a soft choir (the fear of the LORD; wisdom beside God at creation). 30–45 s: lively and rhythmic, crisp plucked strings and light percussion in short phrases (sayings, one after another). 45–60 s: warm and graceful, the opening melody returning full and settled (a worthy woman; the way of life)."),
  bedSound("pro-square", "A busy ancient city square at the gate: footsteps on stone, traders bargaining without clear words, a donkey, coins, a well's bucket, children far off."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const PROVERBS_TRAILER: Episode = {
  id: "PRO-0", kind: "trailer", version: 1, title: "The Way of Wisdom", translation: "WEB", refs: ["PRO 1-31"], genre: "wisdom", status: "published",
  synopsis: "Wisdom calls out in the streets. A father teaches his son, sayings sharp as iron, and two paths — one to life, one to ruin.",
  setting: "The city gate and the family table.",
  disclaimer: "The Way of Wisdom is a dramatized introduction to the book of Proverbs, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", wisdom: "support:wisdom", father: "solomon@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...PROVERBS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Proverbs", "Wisdom calls", "PRO 1-8", "A voice in the public square.", "city-street-stone", [env("b1-square", "pro-square", -24, { from: "1.3" }), mus("b1-motif", "mus-pro-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "PRO 1:20", "[intimate, deliberate] Wisdom calls aloud in the street. She utters her voice in the public squares.", { gap: 0.4 }),
      L("1.4", "wisdom", "PRO 8:1", "[clear, calling] Doesn’t wisdom cry out? Doesn’t understanding raise her voice?", { distance: "mid", gap: 1.2 }),
    ]),
    sc("s2", "The beginning", "PRO 3-9", "A father to his son.", "small-house", [env("b2-room", "loc-kt-room", -26), mus("b2-motif", "mus-pro-motif", -16, { skip: 15, fadeIn: 2, to: "2.2" })], [
      L("2.1", "father", "PRO 9:10", "[warm, grave] The fear of the LORD is the beginning of wisdom.", { distance: "close", gap: 0.5 }),
      L("2.2", "father", "PRO 3:5-6", "[gentle, earnest] Trust in the LORD with all your heart, and don’t lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Before the world", "PRO 8", "Wisdom beside the Creator.", "heavenly", [mus("b3-mus", "mus-job-court", -18)], [
      L("3.1", "wisdom", "PRO 8:22", "[luminous, slow] The LORD possessed me in the beginning of his work, before his deeds of old.", { gap: 0.4 }),
      L("3.2", "wisdom", "PRO 8:30", "[joyful, close] then I was the craftsman by his side. I was a delight day by day,", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "Sayings", "PRO 10-29", "Short and sharp.", "dry", [mus("b4-motif", "mus-pro-motif", -15, { skip: 30, fadeIn: 1, to: "4.6" })], [
      L("4.1", "father", "PRO 15:1", "[calm] A gentle answer turns away wrath,", { gap: 0.2 }),
      S("4.2", "trailer-boom", "A cut between sayings (sound design).", { distance: "near", gain: -9, gap: 0.2 }),
      L("4.3", "wisdom", "PRO 16:18", "[pointed] Pride goes before destruction,", { gap: 0.2 }),
      S("4.4", "trailer-boom", "A cut between sayings (sound design).", { distance: "near", gain: -9, gap: 0.2 }),
      L("4.5", "father", "PRO 27:17", "[firm, wry] Iron sharpens iron;", { gap: 0.2 }),
      L("4.6", "father", "PRO 4:23", "[low, urgent] Keep your heart with all diligence, for out of it is the wellspring of life.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s5", "A worthy woman", "PRO 31", "The book’s last portrait.", "small-house", [mus("b5-motif", "mus-pro-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      exact("5.1", "PRO 31:10", "[warm, admiring] Who can find a worthy woman? For her value is far above rubies.", { gap: 0.5 }),
      exact("5.2", "PRO 31:30", "[tender, sure] but a woman who fears the LORD, she shall be praised.", { gap: 1.6 }),
    ]),
    closing("s6", "Proverbs", "PRO 1-31", "The Way of Wisdom", "Two paths lie before you. Choose wisdom, and live.", "The book’s closing statement, reflecting Proverbs 9:1–18."),
  ],
};
