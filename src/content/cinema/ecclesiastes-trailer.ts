// The Big Picture — Ecclesiastes, "Under the Sun" (v1, 28 Nov 2026; owner: "create for all of the books"). An old
// Preacher looks at life: Vanity → Nothing new → A time for everything → Eternity in the heart → Two are better than
// one → Remember your Creator → The end of the matter. Every Scripture line is word for word from the WEB (checked by
// the validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, V, closing, env, hush, motif, mus, opening, sc } from "./trailer-kit";

const ECCLESIASTES_SOUNDS = [
  motif("mus-ecc-motif", 60, "Ecclesiastes", "0–15 s: sparse and searching, a single plucked lute note repeating over a hollow wind-like drone (vanity of vanities). 15–30 s: a gentle circular melody that turns like seasons, harp and soft strings (a time for everything). 30–45 s: warmer and deeper, a cello line with a hint of longing (eternity set in the heart). 45–60 s: solemn and clear, slow strings resolving to a simple, peaceful final chord (fear God and keep his commandments)."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const ECCLESIASTES_TRAILER: Episode = {
  id: "ECC-0", kind: "trailer", version: 1, title: "Under the Sun", translation: "WEB", refs: ["ECC 1-12"], genre: "wisdom", status: "published",
  synopsis: "An old Preacher who had everything asks what any of it means — and finds a time for everything, eternity in the heart, and the end of the matter.",
  setting: "Jerusalem, under the sun.",
  disclaimer: "Under the Sun is a dramatized introduction to the book of Ecclesiastes, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", preacher: "preacher@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...ECCLESIASTES_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Ecclesiastes", "Vanity", "ECC 1", "An old man who had everything.", "dry", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3" }), mus("b1-motif", "mus-ecc-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      L("1.3", "preacher", "ECC 1:2", "[weary, aged] Vanity of vanities, all is vanity.", { distance: "close", gap: 0.6 }),
      V("1.4", "[low] Wealth. Wisdom. Pleasure. He tried it all.", "Reflects Ecclesiastes 2:1–11.", { gap: 0.4 }),
      L("1.5", "preacher", "ECC 1:9", "[dry, slow] there is no new thing under the sun.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Seasons", "ECC 3", "A time for everything.", "camp-morning", [mus("b2-motif", "mus-ecc-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.4" })], [
      L("2.1", "preacher", "ECC 3:1", "[gentle, measured] For everything there is a season, and a time for every purpose under heaven:", { gap: 0.4 }),
      exact("2.2", "ECC 3:2", "[soft] a time to be born, and a time to die;", { gap: 0.3 }),
      exact("2.3", "ECC 3:4", "[soft, rising] a time to weep, and a time to laugh; a time to mourn, and a time to dance;", { gap: 0.6 }),
      L("2.4", "preacher", "ECC 3:11", "[warm, wondering] He has made everything beautiful in its time. He has also set eternity in their hearts,", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Together", "ECC 4", "Not alone.", "small-house", [env("b3-room", "loc-kt-room", -26), mus("b3-motif", "mus-ecc-motif", -16, { skip: 30, fadeIn: 2, to: "3.1" })], [
      L("3.1", "preacher", "ECC 4:9", "[kind] Two are better than one,", { gap: 0.3 }),
      L("3.2", "preacher", "ECC 4:12", "[quiet, sure] and a threefold cord is not quickly broken.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "Remember", "ECC 12", "Before the years draw near.", "dry", [env("b4-wind", "loc-kt-wind", -26)], [
      L("4.1", "preacher", "ECC 12:1", "[tender, urgent] Remember also your Creator in the days of your youth,", { distance: "close", gap: 0.5 }),
      exact("4.2", "ECC 12:7", "[slow, low] and the dust returns to the earth as it was, and the spirit returns to God who gave it.", { gap: 0.4 }),
      hush("4.3", 1.0, "A pause before the end of the matter (sound design)."),
    ]),
    sc("s5", "The end of the matter", "ECC 12", "The Preacher’s conclusion.", "palace-hall", [mus("b5-motif", "mus-ecc-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("5.1", "preacher", "ECC 12:13", "[clear, final] This is the end of the matter. All has been heard. Fear God and keep his commandments; for this is the whole duty of man.", { gap: 1.6 }),
    ]),
    closing("s6", "Ecclesiastes", "ECC 1-12", "Under the Sun", "Life under the sun is brief. Life with God gives it meaning.", "The book’s closing statement, reflecting Ecclesiastes 3:11 and 12:13."),
  ],
};
