// The Big Picture — Psalms, "Songs of the Heart" (v1, 28 Nov 2026; owner: "create for all of the books"). A book of
// prayers and songs, so the trailer moves by the seasons of the soul: Trust → Wonder → Lament → Repentance → Exile →
// Stillness → Praise. Every Scripture line is word for word from the WEB (checked by the validator); the trailer
// voice's lines are "dramatized" with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { SAMUEL2_TRAILER } from "./samuel2-trailer";
import { G, KIT_LOCAL, L, S, V, closing, env, motif, mus, opening, sc } from "./trailer-kit";

const PSALMS_SOUNDS = [
  motif("mus-psa-motif", 60, "Psalms", "0–15 s: a gentle shepherd's song on a solo lyre (kinnor), warm and pastoral (the LORD is my shepherd). 15–30 s: vast and luminous, high strings opening like a night sky (the heavens declare). 30–45 s: an aching lament, the lyre melody in a low minor over a slow drone, then a river-like flowing figure (why have you forsaken me; by the rivers of Babylon). 45–60 s: rising into full, joyful praise, harps, cymbals, frame drums and a choir (let everything that has breath praise the LORD)."),
];

export const PSALMS_TRAILER: Episode = {
  id: "PSA-0", kind: "trailer", version: 1, title: "Songs of the Heart", translation: "WEB", refs: ["PSA 1-150"], genre: "poetry", status: "published",
  synopsis: "A hundred and fifty songs and prayers for every season of the soul: trust, wonder, grief, guilt, exile, stillness — and praise.",
  setting: "Shepherds’ fields, the temple, and the rivers of Babylon.",
  disclaimer: "Songs of the Heart is a dramatized introduction to the book of Psalms, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", david: "david@king", korah: "support:women-singers", exiles: "support:israel", singers: "support:levites" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SAMUEL2_TRAILER.sounds.filter((s) => s.id === "2sa-dance"), ...PSALMS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Psalms", "Trust", "PSA 23", "A shepherd’s song.", "camp-morning", [env("b1-sheep", "job-estate", -26, { from: "1.3" }), mus("b1-motif", "mus-psa-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      L("1.3", "david", "PSA 23:1", "[warm, intimate] The LORD is my shepherd; I shall lack nothing.", { distance: "close", gap: 0.6 }),
      V("1.4", "[low, warm] A hundred and fifty songs… for every season of the soul.", "Reflects the whole Psalter.", { gap: 1.2 }),
    ]),
    sc("s2", "Wonder", "PSA 8", "A night sky.", "open-plain-night", [env("b2-insects", "loc-kt-insects", -27), mus("b2-motif", "mus-psa-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "singers", "PSA 19:1", "[awed, singing softly] The heavens declare the glory of God. The expanse shows his handiwork.", { distance: "mid", gap: 0.4 }),
      L("2.2", "david", "PSA 8:3-4", "[wondering, quiet] When I consider your heavens, the work of your fingers, the moon and the stars, which you have ordained, what is man, that you think of him?", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Lament", "PSA 22", "A cry, and a thirst for God.", "mountain", [env("b3-wind", "loc-kt-wind", -25), mus("b3-motif", "mus-psa-motif", -16, { skip: 30, fadeIn: 2, to: "3.2" })], [
      L("3.1", "david", "PSA 22:1", "[anguished] My God, my God, why have you forsaken me?", { distance: "close", gap: 0.6 }),
      L("3.2", "korah", "PSA 42:1", "[longing, tender] As the deer pants for the water brooks, so my soul pants after you, God.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s4", "Repentance", "PSA 51", "A king’s confession.", "small-house", [env("b4-room", "loc-kt-room", -26)], [
      L("4.1", "david", "PSA 51:10", "[broken, praying] Create in me a clean heart, O God. Renew a right spirit within me.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s5", "Exile", "PSA 137", "Songs by a foreign river.", "open-plain-night", [env("b5-wind", "loc-kt-wind", -26)], [
      L("5.1", "exiles", "PSA 137:1", "[grieving, low] By the rivers of Babylon, there we sat down. Yes, we wept, when we remembered Zion.", { distance: "mid", gap: 1.2 }),
    ]),
    sc("s6", "Stillness", "PSA 46", "God’s answer, and a valley walked without fear.", "heavenly", [mus("b6-mus", "mus-job-court", -18)], [
      G("6.1", "PSA 46:10", "[calm, immense] Be still, and know that I am God.", { gap: 0.8 }),
      L("6.2", "david", "PSA 23:4", "[steady, trusting] Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me.", { distance: "close", space: "mountain", gap: 1.2 }),
    ]),
    sc("s7", "Praise", "PSA 150", "Everything that has breath.", "palace-hall", [mus("b7-motif", "mus-psa-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      S("7.1", "2sa-dance", "Praise him with the sounding of the trumpet, with cymbals and dancing (150:3–5).", { distance: "mid", gain: -7, seconds: 4.0, gap: 0 }),
      L("7.2", "singers", "PSA 150:6", "[jubilant, singing] Let everything that has breath praise the LORD! Praise the LORD!", { at: "7.1.start", offset: 1.6, distance: "mid", gap: 1.6 }),
    ]),
    closing("s8", "Psalms", "PSA 1-150", "Songs of the Heart", "In every sorrow and every joy, bring it all to God.", "The book’s closing statement, reflecting the Psalms of lament and praise."),
  ],
};
