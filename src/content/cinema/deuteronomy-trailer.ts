// The Big Picture — Deuteronomy, "Choose Life" (v1, 28 Nov 2026; owner: "create for all of the books"). Moses’
// farewell on the edge of the promised land: a reflective trailer. The last sermon → Remember → The great command →
// The choice → The torch passed → Mount Nebo. Every Scripture line is word for word from the WEB (checked by the
// validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { NUMBERS_TRAILER } from "./numbers-trailer";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const DEUTERONOMY_SOUNDS = [
  motif("mus-deu-motif", 60, "Deuteronomy", "0–15 s: an old man’s farewell, a solo ney over a low drone, tender and weathered (memory). 15–30 s: the melody grows solemn and strong, low strings, a heartbeat drum (the great command, the choice). 30–45 s: urgent, rising, the choice between life and death. 45–60 s: a broad, bittersweet resolution in full strings and horns, looking out over a promised land (hope beyond one man’s life)."),
  bedSound("deu-plains", "A vast people gathered on open plains by a river at evening, quiet and listening: wind over grass, distant sheep, tent cloth, the murmur of a great crowd falling silent. No clear words."),
  fx("deu-scroll", "A long scroll unrolled on a stone, a reed pen writing slowly, the scroll rolled up and laid in a wooden chest. Close, quiet. No voices, no music."),
];

export const DEUTERONOMY_TRAILER: Episode = {
  id: "DEU-0", kind: "trailer", version: 1, title: "Choose Life", translation: "WEB", refs: ["DEU 1-34"], genre: "historical-narrative", status: "published",
  synopsis: "Forty years of wandering end at a river. An old prophet’s last words to a new generation: remember, love the LORD with all your heart — and choose life.",
  setting: "The plains of Moab, across the Jordan from Jericho, and Mount Nebo.",
  disclaimer: "Choose Life is a dramatized introduction to the book of Deuteronomy, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", moses: "moses@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...NUMBERS_TRAILER.sounds.filter((s) => s.id.startsWith("num-")), ...DEUTERONOMY_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Deuteronomy", "The last sermon", "DEU 1", "An old man on the edge of the promise.", "open-plain-night", [env("b1-plains", "deu-plains", -24, { from: "1.3" }), mus("b1-motif", "mus-deu-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      V("1.3", "[intimate, deliberate] Forty years of wandering. One river left to cross.", "Reflects Deuteronomy 1:1–3.", { gap: 0.5 }),
      V("1.4", "[low] And an old man… with one last message.", "Reflects Deuteronomy 1:3–5 and 31:1–2.", { gap: 1.4 }),
    ]),
    sc("s2", "Remember", "DEU 8", "The long road was a lesson.", "open-plain-night", [env("b2-plains", "deu-plains", -26), mus("b2-mus", "mus-job-court", -17)], [
      L("2.1", "moses", "DEU 8:2", "[weathered, tender] You shall remember all the way which the LORD your God has led you these forty years in the wilderness,", { distance: "close", gap: 0.5 }),
      L("2.2", "moses", "DEU 8:3", "[slow, wise] man does not live by bread only, but man lives by every word that proceeds out of the LORD’s mouth.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s3", "The great command", "DEU 6", "One God, loved with everything.", "palace-hall", [mus("b3-motif", "mus-deu-motif", -16, { skip: 15, fadeIn: 2, to: "3.2" })], [
      L("3.1", "moses", "DEU 6:4", "[slow, every word] Hear, Israel: The LORD is our God. The LORD is one.", { distance: "close", gap: 0.6 }),
      L("3.2", "moses", "DEU 6:5", "[fervent] You shall love the LORD your God with all your heart, with all your soul, and with all your might.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "The choice", "DEU 30", "Life and death set before them.", "open-plain-night", [env("b4-wind", "loc-kt-wind", -24), mus("b4-motif", "mus-deu-motif", -14, { skip: 30, fadeIn: 1.5, to: "4.2" })], [
      V("4.1", "[low, urgent] Every generation… stands at the same crossroads.", "Reflects Deuteronomy 30:15–20.", { gap: 0.4 }),
      L("4.2", "moses", "DEU 30:19", "[urgent, solemn] I have set before you life and death, the blessing and the curse. Therefore choose life,", { distance: "close", gap: 1.4 }),
    ]),
    sc("s5", "The torch", "DEU 31", "The law written down, and courage passed to Joshua.", "small-house", [env("b5-plains", "deu-plains", -26)], [
      S("5.1", "deu-scroll", "Moses wrote this law and gave it to the priests (31:9).", { distance: "near", gain: -6, seconds: 4.0, gap: 0 }),
      V("5.2", "[warm, low] And to the young man who would lead them in…", "Reflects Deuteronomy 31:7: Moses calls Joshua.", { at: "5.1.start", offset: 2.0, gap: 0.3 }),
      L("5.3", "moses", "DEU 31:8", "[strong, fatherly] He will not fail you nor forsake you. Don’t be afraid. Don’t be discouraged.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s6", "Mount Nebo", "DEU 34", "The promised land seen, not entered.", "mountain", [env("b6-wind", "loc-kt-wind", -22), mus("b6-motif", "mus-deu-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      S("6.1", "loc-kt-steps", "Moses went up from the plains of Moab to Mount Nebo (34:1).", { distance: "mid", gain: -7, gap: 0 }),
      G("6.2", "DEU 34:4", "[gentle, grave] I have caused you to see it with your eyes, but you shall not go over there.", { at: "6.1.start", offset: 1.4, gap: 0.8 }),
      V("6.3", "[quiet] And there, within sight of the promise, Moses died.", "Reflects Deuteronomy 34:5.", { gap: 0.6 }),
      hush("6.4", 1.0, "A pause for Moses (sound design)."),
      V("6.5", "[low, reverent] No prophet like him… whom the LORD knew face to face.", "Reflects Deuteronomy 34:10.", { gap: 1.6 }),
    ]),
    closing("s7", "Deuteronomy", "DEU 1-34", "Choose Life", "Remember what God has done. Love him with all your heart. And choose life.", "The book’s closing statement, reflecting Deuteronomy 8:2, 6:5 and 30:19."),
  ],
};
