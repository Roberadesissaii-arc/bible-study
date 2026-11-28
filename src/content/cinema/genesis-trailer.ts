// The Big Picture — Genesis, "Where It All Began" (v1, 28 Nov 2026; owner: "create for all of the books … start from
// Genesis"). The collection standard (trailer-kit.ts) around six sequences: Creation → Fall → Flood → Promise → Struggle
// → Providence. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's
// lines are marked "dramatized" with the passages they reflect. Abraham's test and the brothers' betrayal are left open.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const GENESIS_SOUNDS = [
  motif("mus-gen-motif", 60, "Genesis", "0–15 s: born out of silence, luminous and wondering (creation). 15–30 s: the same melody turned fragile and minor (the fall, loss). 30–45 s: warm and walking, a slow frame-drum pulse (the call, the journey, the promise). 45–60 s: full strings and horns, majestic and hopeful, resolving (providence)."),
  fx("gen-creation", "A vast cosmic swell out of total silence: a deep low rumble rising into a bright shimmering burst of light, like the first dawn of the world, then settling into a soft hum. No voices, no music."),
  bedSound("gen-garden", "A lush garden at dawn: a clear stream running over stones, many songbirds, leaves in a gentle breeze, a calm and perfect place."),
  fx("gen-fruit", "A crisp bite into a ripe fruit, close, then a sudden hush as the birdsong stops and a cold wind passes. No voices, no music."),
  fx("gen-flood", "The fountains of the deep bursting open: a roaring torrent of rain, rushing floodwater, a great wooden ark creaking and groaning on rising water, thunder. No voices, no music."),
  fx("gen-wrestle", "Two men wrestling at night beside a river: heavy breathing, grunts, feet scraping on stones and gravel, cloth straining, the river rushing, until dawn birds begin. No clear words, no music."),
];

export const GENESIS_TRAILER: Episode = {
  id: "GEN-0", kind: "trailer", version: 1, title: "Where It All Began", translation: "WEB", refs: ["GEN 1-50"], genre: "historical-narrative", status: "published",
  synopsis: "Light out of darkness, a garden and a fall, a flood and a rainbow — and a promise carried by one family through deserts, dreams and betrayal.",
  setting: "Creation, Eden, the flood, the land of Canaan and Egypt.",
  disclaimer: "Where It All Began is a dramatized introduction to the book of Genesis, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", serpent: "support:serpent", cain: "support:cain", abraham: "abraham@trailer", isaac: "isaac@trailer", jacob: "jacob@trailer", brothers: "support:brothers", joseph: "joseph@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...GENESIS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    // 01 · CREATION (Genesis 1–2)
    opening("Genesis", "In the beginning", "GEN 1-2", "Light out of darkness; a world made good; a man and a woman in God’s image.", "mountain", [mus("b1-motif", "mus-gen-motif", -15, { from: "1.3", fadeIn: 3, to: "1.7" }), env("b1-garden", "gen-garden", -24, { from: "1.6" })], [
      V("1.3", "[intimate, deliberate] Before the first sunrise. Before the first breath.", "Reflects Genesis 1:1–2: before the world was made.", { gap: 0.4 }),
      V("1.4", "[low] There was darkness… and the voice of God.", "Reflects Genesis 1:2–3.", { gap: 0.4 }),
      G("1.5", "GEN 1:3", "[slow, majestic] Let there be light,", { gap: 0.2 }),
      S("1.6", "gen-creation", "And there was light (1:3): the first dawn of the world (sound design).", { at: "1.5.start", offset: 0.6, distance: "far", gain: -3 }),
      V("1.7", "[warm, wondering] A world made good. And a man and a woman, made in his image.", "Reflects Genesis 1:31 and 1:27.", { at: "1.5.end", offset: 3.0, gap: 1.0 }),
    ]),
    // 02 · THE FALL (Genesis 3–4)
    sc("s2", "The fall", "GEN 3-4", "A whisper in the garden, a hiding man, and the first murder.", "small-house", [env("b2-garden", "gen-garden", -26, { to: "2.2" }), mus("b2-mus", "mus-job-court", -17, { from: "2.3" })], [
      L("2.1", "serpent", "GEN 3:4", "[sly, soft] You won’t really die,", { distance: "close", gap: 0.4 }),
      S("2.2", "gen-fruit", "The woman took of its fruit and ate, and gave to her husband (3:6).", { distance: "near", gain: -4, seconds: 4.0, gap: 0.2 }),
      G("2.3", "GEN 3:9", "[grave, searching] Where are you?", { gap: 1.0 }),
      V("2.4", "[low] And outside the garden… a brother’s blood cried out from the ground.", "Reflects Genesis 4:8–10.", { gap: 0.4 }),
      L("2.5", "cain", "GEN 4:9", "[cold, defiant] Am I my brother’s keeper?", { gap: 1.4 }),
    ]),
    // 03 · THE FLOOD (Genesis 6–9)
    sc("s3", "The flood", "GEN 6-9", "Judgment by water, and a sign in the cloud.", "open-plain-night", [env("b3-sea", "dan-sea-storm", -22, { to: "3.3" }), mus("b3-mus", "mus-job-calamity", -15, { to: "3.3" })], [
      V("3.1", "[grave] The earth was filled with violence.", "Reflects Genesis 6:11.", { gap: 0.3 }),
      G("3.2", "GEN 6:17", "[thundering] I, even I, will bring the flood of waters on this earth,", { gap: 0 }),
      S("3.3", "gen-flood", "All the fountains of the great deep burst open (7:11).", { distance: "near", gain: -2, seconds: 6.0, gap: 0 }),
      hush("3.4", 1.2, "The waters subside (sound design)."),
      G("3.5", "GEN 9:13", "[gentle, majestic] I set my rainbow in the cloud,", { gap: 1.4 }),
    ]),
    // 04 · THE PROMISE (Genesis 12–22) — the test left open
    sc("s4", "The promise", "GEN 12-22", "A call, a promise beyond counting, and a test on the mountain.", "open-plain-night", [env("b4-night", "loc-kt-wind", -24), env("b4-insects", "loc-kt-insects", -28), mus("b4-motif", "mus-gen-motif", -15, { skip: 30, fadeIn: 2, to: "4.3" })], [
      V("4.1", "[warm] Then God called one man… out of his father’s house.", "Reflects Genesis 12:1–4: the call of Abram.", { gap: 0.3 }),
      G("4.2", "GEN 12:1", "[warm, majestic] Leave your country, and your relatives, and your father’s house, and go to the land that I will show you.", { gap: 0.6 }),
      G("4.3", "GEN 15:5", "[gentle] Look now toward the sky, and count the stars, if you are able to count them.", { gap: 1.0 }),
      V("4.4", "[low] And then… God tested him.", "Reflects Genesis 22:1–2.", { gap: 0.3 }),
      S("4.5", "loc-kt-steps", "Abraham and Isaac go up the mountain together (22:6).", { distance: "mid", gain: -7, gap: 0 }),
      L("4.6", "isaac", "GEN 22:7", "[young, uncertain] Where is the lamb for a burnt offering?", { at: "4.5.start", offset: 1.4, gap: 0.5 }),
      L("4.7", "abraham", "GEN 22:8", "[steady, breaking] God will provide himself the lamb for a burnt offering, my son.", { distance: "close", gap: 0 }),
      hush("4.8", 1.6, "The test is left open for the listener (sound design)."),
    ]),
    // 05 · THE STRUGGLE (Genesis 25–32)
    sc("s5", "The struggle", "GEN 25-32", "A stolen blessing, a night of wrestling, a new name.", "mountain", [env("b5-wind", "loc-kt-wind", -26)], [
      V("5.1", "[low] A son who stole a blessing… and ran into the night.", "Reflects Genesis 27–28: Jacob takes Esau’s blessing and flees.", { gap: 0.4 }),
      S("5.2", "gen-wrestle", "A man wrestled with Jacob until the breaking of the day (32:24).", { distance: "near", gain: -3, seconds: 6.5, gap: 0 }),
      L("5.3", "jacob", "GEN 32:26", "[straining, desperate] I won’t let you go unless you bless me.", { at: "5.2.start", offset: 3.6, distance: "close", gap: 1.2 }),
    ]),
    // 06 · PROVIDENCE (Genesis 37–50)
    sc("s6", "Providence", "GEN 37-50", "A dreamer betrayed, raised up in Egypt, and a family saved.", "palace-hall", [env("b6-palace", "dan-night-palace", -24, { from: "6.3" }), mus("b6-motif", "mus-gen-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      L("6.1", "brothers", "GEN 37:19", "[mocking] Behold, this dreamer comes.", { distance: "mid", space: "open-plain-night", gap: 0.4 }),
      V("6.2", "[low, building] Sold by his brothers. Forgotten in a prison. Raised to the right hand of Pharaoh.", "Reflects Genesis 37:28, 39:20 and 41:40–43.", { gap: 0.6 }),
      L("6.3", "joseph", "GEN 45:4", "[breaking, tender] I am Joseph, your brother,", { distance: "close", gap: 0.8 }),
      L("6.4", "joseph", "GEN 50:20", "[firm, tender] you meant evil against me, but God meant it for good,", { distance: "close", gap: 1.6 }),
    ]),
    // 07 · the standard closing
    closing("s7", "Genesis", "GEN 1-50", "Where It All Began", "Every story has a beginning. Every promise begins with God.", "The book’s closing statement, reflecting Genesis 1:1, 12:2–3 and 50:20."),
  ],
};
