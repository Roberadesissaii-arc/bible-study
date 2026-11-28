// The Big Picture — Ezekiel, "Can These Bones Live?" (v1, 28 Nov 2026; owner: "continue for the rest of them"). A
// vision by the river → A watchman → A new heart → The shepherd → The valley of dry bones → "The LORD is there".
// Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are
// "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const EZEKIEL_SOUNDS = [
  motif("mus-ezk-motif", 60, "Ezekiel", "0–15 s: otherworldly and blazing, shimmering high strings, deep pulses and a sense of wheels turning (visions of God by the river Chebar). 15–30 s: stern and urgent, a watchman's horn call over low drums (warn them from me). 30–45 s: eerie and still, a dry wind-like texture with a slow, rising drone (a valley full of bones). 45–60 s: a mighty awakening, choir and full orchestra rising like breath into a great army, then peaceful (the LORD is there)."),
  fx("ezk-bones", "A vast valley of dry bones: a deep earthquake rumble, then thousands of bones rattling, clattering and knocking together, then a great rushing wind like breath sweeping over them. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const EZEKIEL_TRAILER: Episode = {
  id: "EZK-0", kind: "trailer", version: 1, title: "Can These Bones Live?", translation: "WEB", refs: ["EZK 1-48"], genre: "prophecy", status: "published",
  synopsis: "A priest in exile sees the glory of God by a foreign river, is made a watchman, and stands in a valley of dry bones — and hears the promise of a new heart.",
  setting: "Among the exiles by the river Chebar in Babylon.",
  disclaimer: "Can These Bones Live? is a dramatized introduction to the book of Ezekiel, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", ezekiel: "ezekiel@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...EZEKIEL_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Ezekiel", "Visions", "EZK 1-3", "Glory by a foreign river.", "heavenly", [mus("b1-motif", "mus-ezk-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      L("1.3", "ezekiel", "EZK 1:1", "[awed, slow] as I was among the captives by the river Chebar, the heavens were opened, and I saw visions of God.", { distance: "close", gap: 0.4 }),
      S("1.4", "job-presence", "The appearance of the likeness of the LORD’s glory (1:26–28).", { distance: "mid", gain: -5, seconds: 4.0, gap: 0 }),
      G("1.5", "EZK 3:17", "[grave, immense] Son of man, I have made you a watchman to the house of Israel.", { at: "1.4.start", offset: 2.0, gap: 1.2 }),
    ]),
    sc("s2", "A new heart", "EZK 18-36", "A call to turn, and a promise.", "palace-hall", [mus("b2-motif", "mus-ezk-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      G("2.1", "EZK 18:31", "[pleading, stern] For why will you die, house of Israel?", { gap: 0.6 }),
      G("2.2", "EZK 36:26", "[tender, majestic] I will also give you a new heart, and I will put a new spirit within you. I will take away the stony heart out of your flesh, and I will give you a heart of flesh.", { gap: 1.2 }),
    ]),
    sc("s3", "The shepherd", "EZK 34", "God searches for his scattered sheep.", "mountain", [env("b3-sheep", "job-estate", -27)], [
      G("3.1", "EZK 34:11", "[warm, resolute] Behold, I myself, even I, will search for my sheep, and will seek them out.", { gap: 1.2 }),
    ]),
    sc("s4", "Dry bones", "EZK 37", "A valley full of bones.", "dry", [env("b4-wind", "loc-kt-wind", -22, { to: "4.4" }), mus("b4-motif", "mus-ezk-motif", -15, { skip: 30, fadeIn: 2, to: "4.4" })], [
      exact("4.1", "EZK 37:1", "[hushed, eerie] and set me down in the middle of the valley; and it was full of bones.", { gap: 0.6 }),
      G("4.2", "EZK 37:3", "[searching] Son of man, can these bones live?", { gap: 0.4 }),
      L("4.3", "ezekiel", "EZK 37:3", "[quiet, humbled] Lord GOD, you know.", { distance: "close", gap: 0.4 }),
      G("4.4", "EZK 37:5", "[commanding] Behold, I will cause breath to enter into you, and you will live.", { gap: 0.2 }),
      S("4.5", "ezk-bones", "The bones came together, bone to its bone, and the breath came into them (37:7–10).", { distance: "near", gain: -2, seconds: 6.0, gap: 0 }),
      exact("4.6", "EZK 37:10", "[rising, triumphant] and the breath came into them, and they lived, and stood up on their feet, an exceedingly great army.", { at: "4.5.end", offset: -1.2, gap: 1.2 }),
    ]),
    sc("s5", "The LORD is there", "EZK 47-48", "A river of life and a city’s new name.", "heavenly", [mus("b5-motif", "mus-ezk-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      exact("5.1", "EZK 47:9", "[warm, wondering] and everything will live wherever the river comes.", { gap: 0.6 }),
      hush("5.2", 0.6, "A breath before the city’s name (sound design)."),
      exact("5.3", "EZK 48:35", "[slow, radiant] and the name of the city from that day shall be, ‘The LORD is there.’", { gap: 1.6 }),
    ]),
    closing("s6", "Ezekiel", "EZK 1-48", "Can These Bones Live?", "Where God breathes, the dead live again.", "The book’s closing statement, reflecting Ezekiel 37:1–14."),
  ],
};
