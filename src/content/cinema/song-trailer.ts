// The Big Picture — Song of Solomon, "Strong as Death" (v1, 28 Nov 2026; owner: "create for all of the books"). A love
// song, kept gentle: A rose of Sharon → Spring calling → A night search → Belonging → A love strong as death. Every
// Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized"
// with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, V, bedSound, closing, env, motif, mus, opening, sc } from "./trailer-kit";

const SONG_SOUNDS = [
  motif("mus-sng-motif", 60, "Song of Solomon", "0–15 s: tender and intimate, a solo flute over a soft harp (a rose of Sharon). 15–30 s: bright and blossoming, light strings and birdlike flute trills (spring: rise up, my love). 30–45 s: hushed and yearning, a slow night melody on ney (seeking him whom my soul loves). 45–60 s: full and deep, warm strings swelling with quiet strength to a radiant close (love is strong as death)."),
  bedSound("sng-spring", "A spring garden in the hills: turtledoves cooing, small birds singing, a stream running over stones, leaves in a soft breeze, bees among flowers."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const SONG_TRAILER: Episode = {
  id: "SNG-0", kind: "trailer", version: 1, title: "Strong as Death", translation: "WEB", refs: ["SNG 1-8"], genre: "poetry", status: "published",
  synopsis: "A love song between a bride and her beloved: spring calling, a search by night, belonging — and a love that many waters cannot quench.",
  setting: "Gardens, vineyards and the streets of Jerusalem.",
  disclaimer: "Strong as Death is a dramatized introduction to the Song of Solomon, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", she: "support:the-beloved-bride", he: "support:the-beloved" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SONG_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("the Song of Solomon", "A song", "SNG 1-2", "The song of songs.", "camp-morning", [mus("b1-motif", "mus-sng-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "SNG 1:1", "[warm, deliberate] The Song of songs, which is Solomon’s.", { gap: 0.6 }),
      L("1.4", "she", "SNG 2:1", "[soft, smiling] I am a rose of Sharon, a lily of the valleys.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Spring", "SNG 2", "Rise up and come away.", "camp-morning", [env("b2-spring", "sng-spring", -22), mus("b2-motif", "mus-sng-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      L("2.1", "he", "SNG 2:10-12", "[tender, inviting] Rise up, my love, my beautiful one, and come away. For behold, the winter is past. The rain is over and gone. The flowers appear on the earth. The time of the singing has come,", { distance: "mid", gap: 1.2 }),
    ]),
    sc("s3", "By night", "SNG 3", "A search through the city.", "city-street-stone", [env("b3-insects", "loc-kt-insects", -26), mus("b3-motif", "mus-sng-motif", -16, { skip: 30, fadeIn: 2, to: "3.1" })], [
      L("3.1", "she", "SNG 3:1", "[hushed, longing] By night on my bed, I sought him whom my soul loves. I sought him, but I didn’t find him.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "Belonging", "SNG 2-6", "His banner over me.", "camp-morning", [env("b4-spring", "sng-spring", -26)], [
      L("4.1", "she", "SNG 2:4", "[glowing] His banner over me is love.", { distance: "close", gap: 0.5 }),
      L("4.2", "she", "SNG 6:3", "[joyful, sure] I am my beloved’s, and my beloved is mine.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s5", "Strong as death", "SNG 8", "A seal on the heart.", "small-house", [mus("b5-motif", "mus-sng-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("5.1", "she", "SNG 8:6", "[intense, slow] Set me as a seal on your heart, as a seal on your arm; for love is strong as death.", { distance: "close", gap: 0.5 }),
      L("5.2", "he", "SNG 8:7", "[deep, warm] Many waters can’t quench love, neither can floods drown it.", { distance: "close", gap: 0.8 }),
      V("5.3", "[low, warm] A love that many waters cannot quench.", "Reflects Song of Solomon 8:6–7.", { gap: 1.6 }),
    ]),
    closing("s6", "the Song of Solomon", "SNG 1-8", "Strong as Death", "Love is a gift from God, faithful and fierce.", "The book’s closing statement, reflecting Song of Solomon 8:6–7."),
  ],
};
