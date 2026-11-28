// The Big Picture — Ezra, "Return and Rebuild" (v1, 28 Nov 2026; owner: "create for all of the books"). A decree →
// The road home → A foundation laid with shouting and weeping → Opposition → A house finished → A scribe who sets his
// heart on God's law. Every Scripture line is word for word from the WEB (checked by the validator); the trailer
// voice's lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { SAMUEL2_TRAILER } from "./samuel2-trailer";
import { KIT_LOCAL, L, S, V, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const EZRA_SOUNDS = [
  motif("mus-ezr-motif", 60, "Ezra", "0–15 s: a hopeful dawn, a solo ney over soft strings, slow and expectant (a decree, the road home). 15–30 s: bittersweet and full, choir and frame drums with an aching undertone (a foundation laid; joy and weeping). 30–45 s: uneasy and stalled, a repeating low figure that stops and starts (opposition; the work halted). 45–60 s: steady and devoted, warm lyre and strings building to a quiet, resolved close (a house finished; a scribe teaching God's law)."),
  fx("ezr-foundation", "A huge crowd at a building site: trumpets and cymbals, people shouting with joy, and woven through it old men weeping aloud, so the joy and the weeping blend into one great noise heard far away. No clear words, no music melody."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const EZRA_TRAILER: Episode = {
  id: "EZR-0", kind: "trailer", version: 2, title: "Return and Rebuild", translation: "WEB", refs: ["EZR 1-10"], genre: "historical-narrative", status: "published",
  synopsis: "After seventy years a king says: go home. A foundation laid with shouting and weeping, years of opposition, a temple finished with joy — and a scribe who sets his heart on God’s law.",
  setting: "Babylon, the road home, and the ruins of Jerusalem.",
  disclaimer: "Return and Rebuild is a dramatized introduction to the book of Ezra, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", cyrus: "cyrus@trailer", singers: "support:levites", ezra: "ezra@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SAMUEL2_TRAILER.sounds.filter((s) => s.id === "2sa-dance"), ...EZRA_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Ezra", "Go up", "EZR 1-2", "A decree, and the road home.", "palace-hall", [mus("b1-motif", "mus-ezr-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      L("1.3", "cyrus", "EZR 1:3", "[regal, proclaiming] Whoever there is among you of all his people, may his God be with him, and let him go up to Jerusalem,", { gap: 0.6 }),
      S("1.4", "loc-kt-steps", "The exiles set out for Jerusalem (1:5–2:1).", { distance: "mid", gain: -7, gap: 0 }),
      V("1.5", "[low, hopeful] After seventy years… the long road home.", "Reflects Ezra 1:5–2:70.", { at: "1.4.start", offset: 1.4, gap: 1.2 }),
    ]),
    sc("s2", "A foundation", "EZR 3", "Shouts of joy and loud weeping.", "city-street-stone", [mus("b2-motif", "mus-ezr-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      L("2.1", "singers", "EZR 3:11", "[singing, joyful] For he is good, for his loving kindness endures forever toward Israel.", { distance: "mid", gap: 0 }),
      S("2.2", "ezr-foundation", "The foundation was laid; the people shouted and the old men wept (3:11–12).", { at: "2.1.end", offset: -0.6, distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      exact("2.3", "EZR 3:13", "[moved, slow] so that the people could not discern the noise of the shout of joy from the noise of the weeping of the people;", { at: "2.2.start", offset: 2.0, gap: 1.2 }),
    ]),
    sc("s3", "Opposition", "EZR 4", "The work stops.", "dry", [env("b3-wind", "loc-kt-wind", -24), mus("b3-motif", "mus-ezr-motif", -16, { skip: 30, fadeIn: 1.5, to: "3.2" })], [
      exact("3.1", "EZR 4:4", "[grave] Then the people of the land weakened the hands of the people of Judah, and troubled them in building.", { gap: 0.6 }),
      V("3.2", "[low] And the work stopped… for years.", "Reflects Ezra 4:24.", { gap: 1.2 }),
    ]),
    sc("s4", "A house finished", "EZR 5-6", "Prophets stir the people, and the temple is dedicated.", "city-street-stone", [], [
      S("4.1", "2sa-dance", "They kept the dedication of the house of God with joy (6:16).", { distance: "mid", gain: -6, seconds: 4.0, gap: 0 }),
      exact("4.2", "EZR 6:16", "[joyful] The children of Israel, the priests, the Levites, and the rest of the children of the captivity, kept the dedication of this house of God with joy.", { at: "4.1.start", offset: 1.5, gap: 1.2 }),
    ]),
    sc("s5", "A scribe", "EZR 7-10", "Ezra comes, teaches, and prays.", "palace-hall", [mus("b5-motif", "mus-ezr-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      exact("5.1", "EZR 7:10", "[warm, deliberate] For Ezra had set his heart to seek the LORD’s law, and to do it, and to teach statutes and ordinances in Israel.", { gap: 0.6 }),
      L("5.2", "ezra", "EZR 9:6", "[broken, praying] My God, I am ashamed and blush to lift up my face to you, my God,", { distance: "close", gap: 1.6 }),
    ]),
    closing("s6", "Ezra", "EZR 1-10", "Return and Rebuild", "God brings his people home, and rebuilds what was broken.", "The book’s closing statement, reflecting Ezra 1:1–6 and 6:14–16."),
  ],
};
