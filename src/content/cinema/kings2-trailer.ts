// The Big Picture — 2 Kings, "Chariots of Fire" (v1, 28 Nov 2026; owner: "create for all of the books"). A prophet
// taken up → Unseen armies → Israel falls → A king’s prayer → A lost book → Jerusalem burns, and a captive king is
// lifted up. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines
// are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";
import { JOB_SOUNDS } from "./job";

const KINGS2_SOUNDS = [
  motif("mus-2ki-motif", 60, "2 Kings", "0–15 s: a soaring, fiery theme, brass and rushing strings (a chariot of fire, a prophet taken up). 15–30 s: mysterious and shimmering, high strings and soft bells (unseen armies on the hills). 30–45 s: dark and heavy, slow war drums and low horns (Assyria, Babylon, a city burning). 45–60 s: after the ruin, a fragile, hopeful melody on a solo ney with warm strings (a captive king lifted from prison)."),
  fx("2ki-chariot", "A whirlwind rising with a rushing roar, galloping horses and chariot wheels made of fire thundering past overhead and soaring up into the sky, fading into the wind. No voices, no music."),
  fx("2ki-burning", "A great stone city burning at night: roaring fire, timbers cracking and crashing down, walls collapsing, distant wailing without clear words. No music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const KINGS2_TRAILER: Episode = {
  id: "2KI-0", kind: "trailer", version: 2, title: "Chariots of Fire", translation: "WEB", refs: ["2KI 1-25"], genre: "historical-narrative", status: "published",
  synopsis: "A prophet taken up in a whirlwind, armies of fire on the hills, a king’s prayer and a lost book found — and two kingdoms falling into exile, with one small light of hope.",
  setting: "The Jordan, Dothan, Samaria, Jerusalem and Babylon.",
  disclaimer: "Chariots of Fire is a dramatized introduction to the book of 2 Kings, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", elijah: "elijah@trailer", elisha: "elisha@trailer", hezekiah: "hezekiah@trailer", priest: "support:hilkiah" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...KINGS2_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("2 Kings", "A prophet taken up", "2KI 2", "A double portion, and a chariot of fire.", "open-plain-night", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3", to: "1.5" }), mus("b1-motif", "mus-2ki-motif", -15, { from: "1.5", fadeIn: 1.5, to: "1.6" })], [
      L("1.3", "elijah", "2KI 2:9", "[warm, aged] Ask what I shall do for you, before I am taken from you.", { gap: 0.4 }),
      L("1.4", "elisha", "2KI 2:9", "[earnest] Please let a double portion of your spirit be on me.", { distance: "close", gap: 0.3 }),
      S("1.5", "2ki-chariot", "A chariot of fire and horses of fire; Elijah went up by a whirlwind into heaven (2:11).", { distance: "near", gain: -2, seconds: 5.0, gap: 0 }),
      L("1.6", "elisha", "2KI 2:12", "[crying out] My father, my father, the chariots of Israel and its horsemen!", { at: "1.5.end", offset: -1.0, gap: 1.2 }),
    ]),
    sc("s2", "Unseen armies", "2KI 6", "A city surrounded, and the hills full of fire.", "mountain", [env("b2-night", "loc-kt-insects", -26), mus("b2-motif", "mus-2ki-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      L("2.1", "elisha", "2KI 6:16", "[calm, certain] Don’t be afraid, for those who are with us are more than those who are with them.", { gap: 0.4 }),
      L("2.2", "elisha", "2KI 6:17", "[praying, hushed] LORD, please open his eyes, that he may see.", { distance: "close", gap: 0.4 }),
      exact("2.3", "2KI 6:17", "[wondering] and behold, the mountain was full of horses and chariots of fire around Elisha.", { gap: 1.2 }),
    ]),
    sc("s3", "Israel falls", "2KI 17", "The northern kingdom carried away.", "dry", [mus("b3-motif", "mus-2ki-motif", -15, { skip: 30, fadeIn: 1.5, to: "3.2" })], [
      S("3.1", "trailer-boom", "Assyria takes Samaria (17:5–6).", { distance: "near", gain: -3, gap: 0.2 }),
      exact("3.2", "2KI 17:23", "[grave] So Israel was carried away out of their own land to Assyria to this day.", { gap: 1.2 }),
    ]),
    sc("s4", "A king’s prayer", "2KI 19", "Hezekiah before the LORD, and a night in the Assyrian camp.", "palace-hall", [env("b4-night", "loc-kt-insects", -26, { from: "4.2" })], [
      L("4.1", "hezekiah", "2KI 19:19", "[urgent, praying] Now therefore, LORD our God, save us, I beg you, out of his hand, that all the kingdoms of the earth may know that you, LORD, are God alone.", { distance: "close", gap: 0.6 }),
      exact("4.2", "2KI 19:35", "[low, ominous] That night, the LORD’s angel went out and struck one hundred eighty-five thousand in the camp of the Assyrians.", { gap: 1.2 }),
    ]),
    sc("s5", "A lost book", "2KI 22-23", "The law found in the temple, and a king who tore his clothes.", "palace-hall", [env("b5-room", "loc-kt-room", -26)], [
      L("5.1", "priest", "2KI 22:8", "[astonished] I have found the book of the law in the LORD’s house.", { gap: 0.5 }),
      S("5.2", "job-tear", "When the king heard the words of the law, he tore his clothes (22:11).", { distance: "near", gain: -5, seconds: 2.5, gap: 0.2 }),
      exact("5.3", "2KI 22:11", "[quiet, solemn] When the king had heard the words of the book of the law, he tore his clothes.", { at: "5.2.start", offset: 0.6, gap: 1.2 }),
    ]),
    sc("s6", "Exile", "2KI 25", "Jerusalem burns, and a captive king is lifted up.", "city-street-stone", [env("b6-burn", "2ki-burning", -20, { to: "6.2" }), mus("b6-motif", "mus-2ki-motif", -13, { skip: 45, from: "6.3", fadeIn: 2, tail: 1.5 })], [
      exact("6.1", "2KI 25:9", "[grave, slow] He burned the LORD’s house, the king’s house, and all the houses of Jerusalem.", { gap: 0.6 }),
      hush("6.2", 1.0, "Silence after the fire (sound design)."),
      V("6.3", "[low, tender] And yet… in a far country, a captive king was lifted from prison.", "Reflects 2 Kings 25:27–30.", { gap: 0.4 }),
      exact("6.4", "2KI 25:29", "[warm, quiet] and changed his prison garments.", { gap: 1.6 }),
    ]),
    closing("s7", "2 Kings", "2KI 1-25", "Chariots of Fire", "Kingdoms fall. But God keeps a light burning for the house of David.", "The book’s closing statement, reflecting 2 Kings 8:19 and 25:27–30."),
  ],
};
