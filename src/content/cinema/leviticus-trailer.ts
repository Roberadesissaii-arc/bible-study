// The Big Picture — Leviticus, "Be Holy" (v1, 28 Nov 2026; owner: "create for all of the books"). A book of worship
// and law, so a quieter, reverent trailer around one question: how can sinners live near a holy God? Sacrifice →
// Holiness → Atonement → A holy people. Every Scripture line is word for word from the WEB (checked by the
// validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { GENESIS_TRAILER } from "./genesis-trailer";
import { EXODUS_TRAILER } from "./exodus-trailer";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const LEVITICUS_SOUNDS = [
  motif("mus-lev-motif", 60, "Leviticus", "0–20 s: hushed and reverent, a single ney over a soft drone inside a sacred tent (holiness, awe). 20–40 s: grave and searching, low strings, a slow pulse (sin, sacrifice, atonement). 40–60 s: the melody opens into warm, bright strings and a gentle frame drum, joyful and free (cleansing, jubilee, God walking among his people)."),
  bedSound("lev-tent", "Inside a great tent sanctuary: heavy woven curtains stirring, an oil lamp burning, incense smoke, the hush of a holy place, distant camp sounds outside."),
  fx("lev-altar", "Fire falling from the sky onto a stone altar and consuming the offering in a sudden roar, then a great crowd shouting and falling to the ground. No clear words, no music."),
  fx("lev-strange-fire", "Two censers swinging with burning incense, then a sudden blast of fire rushing out and devouring, and a heavy silence. No voices, no music."),
  fx("lev-goat", "A goat bleating as it is led away into the desert, small hooves on stones fading into the distance, wind over empty land. No voices, no music."),
  fx("lev-shofar", "A ram's horn trumpet sounding a long joyful blast across a camp, answered by distant cheering and the sound of many people returning home. No clear words, no music."),
];

export const LEVITICUS_TRAILER: Episode = {
  id: "LEV-0", kind: "trailer", version: 1, title: "Be Holy", translation: "WEB", refs: ["LEV 1-27"], genre: "historical-narrative", status: "published",
  synopsis: "A holy God has come to live among his people. Fire on the altar, blood that atones, a goat sent into the wilderness — and a call to be holy, as he is holy.",
  setting: "The Tent of Meeting in the camp of Israel at Mount Sinai.",
  disclaimer: "Be Holy is a dramatized introduction to the book of Leviticus, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", moses: "moses@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...GENESIS_TRAILER.sounds.filter((s) => s.id.startsWith("gen-")), ...EXODUS_TRAILER.sounds.filter((s) => s.id.startsWith("exo-")), ...LEVITICUS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Leviticus", "The tent", "LEV 1", "God among his people — and the question that raises.", "small-house", [env("b1-tent", "lev-tent", -24, { from: "1.3" }), mus("b1-motif", "mus-lev-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      V("1.3", "[intimate, deliberate] God had come to live among his people.", "Reflects Exodus 40:34 and Leviticus 1:1.", { gap: 0.5 }),
      V("1.4", "[low] But how could sinners… come near a holy God?", "Reflects Leviticus 10:3 and 16:2.", { gap: 1.4 }),
    ]),
    sc("s2", "Sacrifice", "LEV 1-9", "Blood that atones, and fire from the LORD.", "small-house", [env("b2-tent", "lev-tent", -26), mus("b2-mus", "mus-job-court", -17)], [
      G("2.1", "LEV 17:11", "[grave, slow] it is the blood that makes atonement by reason of the life.", { gap: 0.6 }),
      S("2.2", "lev-altar", "Fire came out from before the LORD and consumed the offering; the people shouted and fell on their faces (9:24).", { distance: "mid", gain: -3, seconds: 5.0, space: "open-plain-night", gap: 0.4 }),
    ]),
    sc("s3", "Holy fire", "LEV 10", "Even the priests learned how holy he is.", "small-house", [env("b3-tent", "lev-tent", -26)], [
      V("3.1", "[low] Even the priests would learn… how holy he is.", "Reflects Leviticus 10:1–3.", { gap: 0 }),
      S("3.2", "lev-strange-fire", "Nadab and Abihu offered strange fire, and fire from the LORD devoured them (10:1–2).", { distance: "near", gain: -3, seconds: 4.0, gap: 0.4 }),
      L("3.3", "moses", "LEV 10:3", "[grave, quiet] I will show myself holy to those who come near me,", { distance: "close", gap: 0.3 }),
      hush("3.4", 1.6, "“Aaron held his peace” (10:3) (sound design)."),
    ]),
    sc("s4", "The Day of Atonement", "LEV 16", "Once a year, the holiest place; a goat sent into the wilderness.", "small-house", [env("b4-wind", "loc-kt-wind", -26, { from: "4.2" }), mus("b4-motif", "mus-lev-motif", -15, { skip: 20, fadeIn: 2, to: "4.3" })], [
      V("4.1", "[hushed] Once a year, one man would enter the holiest place.", "Reflects Leviticus 16:2–34.", { gap: 0.4 }),
      S("4.2", "lev-goat", "Aaron laid the people’s sins on the head of the live goat and sent him into the wilderness (16:21).", { distance: "mid", gain: -5, seconds: 5.0, space: "open-plain-night", gap: 0 }),
      G("4.3", "LEV 16:30", "[gentle, majestic] You shall be clean from all your sins before the LORD.", { at: "4.2.start", offset: 2.6, gap: 1.2 }),
    ]),
    sc("s5", "A holy people", "LEV 19-26", "Be holy, love your neighbour, proclaim liberty — and God walking among them.", "palace-hall", [mus("b5-motif", "mus-lev-motif", -13, { skip: 40, fadeIn: 2.5, tail: 1.5 })], [
      G("5.1", "LEV 19:2", "[majestic] You shall be holy; for I, the LORD your God, am holy.", { gap: 0.5 }),
      G("5.2", "LEV 19:18", "[warm] you shall love your neighbor as yourself.", { gap: 0.6 }),
      S("5.3", "lev-shofar", "The trumpet of the jubilee (25:9–10).", { distance: "far", gain: -5, seconds: 4.5, space: "open-plain-night", gap: 0 }),
      G("5.4", "LEV 25:10", "[rising, joyful] proclaim liberty throughout the land to all its inhabitants.", { at: "5.3.start", offset: 2.2, gap: 0.8 }),
      G("5.5", "LEV 26:12", "[tender, majestic] I will walk among you, and will be your God, and you will be my people.", { gap: 1.6 }),
    ]),
    closing("s6", "Leviticus", "LEV 1-27", "Be Holy", "A holy God makes a way for his people to come near.", "The book’s closing statement, reflecting Leviticus 16:30, 17:11 and 26:12."),
  ],
};
