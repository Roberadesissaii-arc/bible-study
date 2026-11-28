// The Big Picture — Esther, "For Such a Time as This" (v1, 28 Nov 2026; owner: "create for all of the books"). An
// orphan crowned → A decree of death → "If I perish, I perish" → The golden scepter → A sleepless night and a great
// reversal → Light and gladness. God is never named in Esther, so the LORD has no voice here; the trailer voice says
// so. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are
// "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const ESTHER_SOUNDS = [
  motif("mus-est-motif", 60, "Esther", "0–15 s: an elegant, mysterious Persian court melody on santur and soft strings (an orphan girl crowned queen). 15–30 s: menacing and cold, low strings and a slow, heavy drum (a decree of death sealed with the king's ring). 30–45 s: suspense, a held breath, a lone ney over a trembling pulse (a queen walking unsummoned toward the throne). 45–60 s: the tension breaks into joyful celebration, frame drums, lyres and a dancing melody (sorrow turned to gladness)."),
  fx("est-decree", "A royal signet ring pressed into hot wax, scrolls rolled and tied, then couriers on fast horses galloping away in every direction. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const ESTHER_TRAILER: Episode = {
  id: "EST-0", kind: "trailer", version: 1, title: "For Such a Time as This", translation: "WEB", refs: ["EST 1-10"], genre: "historical-narrative", status: "published",
  synopsis: "An orphan becomes queen of Persia. A decree to destroy her people. A choice to risk everything — and a sleepless night that turns the whole story upside down.",
  setting: "The palace of Susa in the Persian empire.",
  disclaimer: "For Such a Time as This is a dramatized introduction to the book of Esther, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", esther: "esther@trailer", mordecai: "mordecai@trailer", king: "ahasuerus@trailer", haman: "haman@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...ESTHER_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Esther", "A queen", "EST 2", "An orphan crowned.", "palace-hall", [mus("b1-motif", "mus-est-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "EST 2:17", "[intimate, deliberate] so that he set the royal crown on her head, and made her queen instead of Vashti.", { gap: 0.5 }),
      V("1.4", "[low] An orphan… now a queen. And no one knew who her people were.", "Reflects Esther 2:7 and 2:10.", { gap: 1.2 }),
    ]),
    sc("s2", "A decree", "EST 3", "One man’s pride, and a law to destroy a people.", "palace-hall", [mus("b2-motif", "mus-est-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      exact("2.1", "EST 3:5", "[cold] When Haman saw that Mordecai didn’t bow down nor pay him homage, Haman was full of wrath.", { gap: 0.3 }),
      S("2.2", "est-decree", "Letters were sent by couriers into all the king’s provinces (3:12–13).", { distance: "near", gain: -4, seconds: 4.5, gap: 0 }),
      exact("2.3", "EST 3:13", "[grave, slow] to destroy, to kill, and to cause to perish, all Jews, both young and old,", { at: "2.2.start", offset: 2.2, gap: 1.2 }),
    ]),
    sc("s3", "A choice", "EST 4", "A cousin’s question, and a queen’s answer.", "small-house", [env("b3-room", "loc-kt-room", -26), mus("b3-motif", "mus-est-motif", -16, { skip: 30, fadeIn: 2, tail: 0.8 })], [
      L("3.1", "mordecai", "EST 4:14", "[urgent, low] Who knows if you haven’t come to the kingdom for such a time as this?", { distance: "close", gap: 0.8 }),
      L("3.2", "esther", "EST 4:16", "[quiet, resolved] Then I will go in to the king, which is against the law; and if I perish, I perish.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s4", "The throne room", "EST 5", "The golden scepter.", "palace-hall", [env("b4-court", "job-court", -26)], [
      S("4.1", "loc-kt-steps", "Esther stood in the inner court of the king’s house (5:1).", { distance: "mid", gain: -8, gap: 0 }),
      hush("4.2", 0.8, "A held breath before the king speaks (sound design)."),
      L("4.3", "king", "EST 5:3", "[regal, warm] What would you like, queen Esther? What is your request? It shall be given you even to the half of the kingdom.", { gap: 1.2 }),
    ]),
    sc("s5", "A reversal", "EST 6-7", "A sleepless king, and the enemy unmasked.", "palace-hall", [mus("b5-mus", "mus-job-court", -17, { to: "5.3" })], [
      exact("5.1", "EST 6:1", "[low, intrigued] On that night, the king couldn’t sleep.", { gap: 0.6 }),
      L("5.2", "haman", "EST 6:11", "[bitter, proclaiming] Thus it shall be done to the man whom the king delights to honor!", { distance: "mid", space: "city-street-stone", gap: 0.6 }),
      L("5.3", "esther", "EST 7:6", "[fierce, pointing] An adversary and an enemy, even this wicked Haman!", { gap: 0.4 }),
      S("5.4", "trailer-boom", "Haman was afraid before the king and the queen (7:6).", { distance: "near", gain: -3, gap: 1.0 }),
    ]),
    sc("s6", "Gladness", "EST 8-10", "Sorrow turned to joy.", "city-street-stone", [env("b6-feast", "dan-feast", -24), mus("b6-motif", "mus-est-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      exact("6.1", "EST 8:16", "[joyful] The Jews had light, gladness, joy, and honor.", { gap: 0.8 }),
      V("6.2", "[low, wondering] God’s name is never spoken in this book… yet his hand is on every page.", "Reflects the whole book of Esther, where God is not named.", { gap: 1.6 }),
    ]),
    closing("s7", "Esther", "EST 1-10", "For Such a Time as This", "Even when God seems hidden, he is never absent.", "The book’s closing statement, reflecting Esther 4:14."),
  ],
};
