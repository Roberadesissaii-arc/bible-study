// The Big Picture — 1 Kings, "The Still Small Voice" (v1, 28 Nov 2026; owner: "create for all of the books"). A gift of
// wisdom → A temple → A kingdom torn → Fire on Carmel → A whisper on Horeb. Every Scripture line is word for word from
// the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const KINGS1_SOUNDS = [
  motif("mus-1ki-motif", 60, "1 Kings", "0–15 s: a serene, noble melody on lyre and soft strings (a young king asks for wisdom). 15–30 s: grand and golden, a choir humming and ram's horns (the temple filled with glory). 30–45 s: the melody splits into two clashing lines, tense frame drums building (a kingdom torn; prophets of Baal on Carmel). 45–60 s: after a sudden hush, a single fragile flute, intimate and full of wonder (a still small voice)."),
  bedSound("1ki-carmel", "A dry mountaintop in drought: hot wind over bare rock, hundreds of men chanting and crying out far off without clear words, cracking dry ground, no birds."),
  fx("1ki-fire", "Fire falling from the sky onto a stone altar soaked with water: a deep rushing roar from above, a blinding blast of flame, stones cracking, water hissing into steam, then a vast crowd gasping. No clear words, no music."),
  fx("1ki-horeb", "On a mountain: a great wind tearing at rocks, then a rumbling earthquake, then a roaring fire, each fading away one after the other into deep, near silence. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const KINGS1_TRAILER: Episode = {
  id: "1KI-0", kind: "trailer", version: 1, title: "The Still Small Voice", translation: "WEB", refs: ["1KI 1-22"], genre: "historical-narrative", status: "published",
  synopsis: "A young king asks for wisdom and builds God a house — then a kingdom is torn in two, and a lone prophet calls down fire, and hears God in a whisper.",
  setting: "Gibeon, Jerusalem, Mount Carmel and Mount Horeb.",
  disclaimer: "The Still Small Voice is a dramatized introduction to the book of 1 Kings, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", solomon: "solomon@trailer", mother: "support:true-mother", elijah: "elijah@trailer", people: "support:israel" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...KINGS1_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("1 Kings", "A gift of wisdom", "1KI 3", "A dream at Gibeon.", "heavenly", [mus("b1-motif", "mus-1ki-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      G("1.3", "1KI 3:5", "[gentle, majestic] Ask for what I should give you.", { gap: 0.6 }),
      L("1.4", "solomon", "1KI 3:9", "[young, humble] Give your servant therefore an understanding heart to judge your people,", { distance: "close", space: "small-house", gap: 1.2 }),
    ]),
    sc("s2", "Wisdom", "1KI 3", "Two mothers and one living child.", "palace-hall", [env("b2-court", "job-court", -26)], [
      L("2.1", "solomon", "1KI 3:25", "[calm, testing] Divide the living child in two, and give half to the one, and half to the other.", { gap: 0.3 }),
      L("2.2", "mother", "1KI 3:26", "[desperate, pleading] Oh, my lord, give her the living child, and in no way kill him!", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Glory", "1KI 8-12", "A house for God, a heart turned away, a kingdom torn.", "palace-hall", [mus("b3-motif", "mus-1ki-motif", -14, { skip: 15, fadeIn: 1.5, to: "3.3" })], [
      L("3.1", "solomon", "1KI 8:27", "[awed, lifted] But will God in very deed dwell on the earth? Behold, heaven and the heaven of heavens can’t contain you; how much less this house that I have built!", { gap: 0.8 }),
      V("3.2", "[low] But the wisest king… turned his heart away.", "Reflects 1 Kings 11:1–6.", { gap: 0.3 }),
      G("3.3", "1KI 11:11", "[grave] I will surely tear the kingdom from you,", { gap: 0.6 }),
      S("3.4", "trailer-boom", "The kingdom divided (12:16–20).", { distance: "near", gain: -3, gap: 1.0 }),
    ]),
    sc("s4", "Fire", "1KI 17-18", "A drought, a challenge, and fire from heaven.", "mountain", [env("b4-carmel", "1ki-carmel", -22, { to: "4.4" }), mus("b4-motif", "mus-1ki-motif", -15, { skip: 30, fadeIn: 2, to: "4.4" })], [
      L("4.1", "elijah", "1KI 17:1", "[fierce, certain] As the LORD, the God of Israel, lives, before whom I stand, there shall not be dew nor rain these years,", { gap: 0.6 }),
      L("4.2", "elijah", "1KI 18:21", "[thundering] How long will you waver between the two sides? If the LORD is God, follow him; but if Baal, then follow him.", { gap: 0.4 }),
      L("4.3", "elijah", "1KI 18:24", "[slow, daring] The God who answers by fire, let him be God.", { gap: 0.3 }),
      S("4.4", "1ki-fire", "The LORD’s fire fell and consumed the burnt offering (18:38).", { distance: "near", gain: -2, seconds: 5.0, gap: 0 }),
      L("4.5", "people", "1KI 18:39", "[overwhelmed, shouting] The LORD, he is God! The LORD, he is God!", { at: "4.4.end", offset: -0.8, distance: "mid", gap: 1.2 }),
    ]),
    sc("s5", "A whisper", "1KI 19", "A prophet at the end of himself, and God in a whisper.", "mountain", [env("b5-wind", "loc-kt-wind", -26, { to: "5.2" })], [
      L("5.1", "elijah", "1KI 19:4", "[exhausted, broken] It is enough. Now, O LORD, take away my life;", { distance: "close", gap: 0.4 }),
      S("5.2", "1ki-horeb", "Wind, earthquake and fire; the LORD was not in them (19:11–12).", { distance: "mid", gain: -3, seconds: 6.0, gap: 0 }),
      hush("5.3", 1.0, "Silence after the fire (sound design)."),
      exact("5.4", "1KI 19:12", "[hushed, wondering] After the fire, there was a still small voice.", { gap: 0.6 }),
      G("5.5", "1KI 19:13", "[soft, close] What are you doing here, Elijah?", { space: "small-house", gap: 0.4 }),
    ]),
    sc("s6", "A promise kept", "1KI 19-22", "The flute’s quiet turn before the title.", "dry", [mus("b6-motif", "mus-1ki-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      V("6.1", "[warm, low] Kingdoms rise and fall. But God is never silent.", "Reflects 1 Kings 19:11–18.", { gap: 1.6 }),
    ]),
    closing("s7", "1 Kings", "1KI 1-22", "The Still Small Voice", "Kings rise and fall. The LORD alone is God.", "The book’s closing statement, reflecting 1 Kings 18:39."),
  ],
};
