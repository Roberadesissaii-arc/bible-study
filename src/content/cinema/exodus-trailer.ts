// The Big Picture — Exodus, "Out of Egypt" (v1, 28 Nov 2026; owner: "create for all of the books"). The collection
// standard around six sequences: Bondage → Call → Confrontation → Deliverance → Covenant → Glory. Every Scripture line
// is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the passages
// they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { GENESIS_TRAILER } from "./genesis-trailer";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const EXODUS_SOUNDS = [
  motif("mus-exo-motif", 60, "Exodus", "0–15 s: low and heavy, a lament under the whip (bondage). 15–30 s: the melody rising, tense, a pulse of confrontation (the call, Pharaoh). 30–45 s: driving and triumphant, frame drums and strings in full stride (deliverance through the sea). 45–60 s: majestic and reverent, broad horns, resolving (covenant and glory)."),
  bedSound("exo-bondage", "Slaves making bricks in ancient Egypt under a hot sun: mud slapped into wooden moulds, heavy loads set down, chains, a taskmaster's whip cracking, exhausted groans, no clear words."),
  bedSound("exo-nile", "The bank of a great river at dawn: slow water lapping among tall papyrus reeds, reeds rustling, waterbirds, a soft warm wind."),
  fx("exo-bush", "A desert bush burning on a mountainside: a steady fire crackling and roaring yet never dying down, wind over rocks, then a deep hush. No voices, no music."),
  fx("exo-plagues", "A storm of plagues in quick succession: crashing hail and thunder, a roaring swarm of locusts, croaking frogs, then sudden darkness and silence. No voices, no music."),
  fx("exo-cry", "At midnight, a great cry of mourning rising from a whole city at once, wailing heard across rooftops in the dark, dogs silent. Distant, no clear words, no music."),
  fx("exo-sea", "A strong east wind howling all night as great walls of water roar apart, then chariots and horses thundering, and the sea crashing back over them. No voices, no music."),
  fx("exo-sinai", "Thunder and lightning on a mountain wrapped in thick cloud, and the long blast of an exceedingly loud ram's horn trumpet growing louder, a whole camp trembling. No voices, no music."),
];

export const EXODUS_TRAILER: Episode = {
  id: "EXO-0", kind: "trailer", version: 1, title: "Out of Egypt", translation: "WEB", refs: ["EXO 1-40"], genre: "historical-narrative", status: "published",
  synopsis: "A people crushed in slavery, a voice from a burning bush, a king who will not let them go — and a God who brings them through the sea to make them his own.",
  setting: "Egypt, the wilderness of Midian, the Red Sea and Mount Sinai.",
  disclaimer: "Out of Egypt is a dramatized introduction to the book of Exodus, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", moses: "moses@trailer", pharaoh: "pharaoh@trailer", people: "support:israel" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...GENESIS_TRAILER.sounds.filter((s) => s.id.startsWith("gen-")), ...EXODUS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    // 01 · BONDAGE (Exodus 1–2)
    opening("Exodus", "Bondage", "EXO 1-2", "A people crushed, and a child hidden in the reeds.", "open-plain-night", [env("b1-bondage", "exo-bondage", -22, { from: "1.3", to: "1.3" }), env("b1-nile", "exo-nile", -24, { from: "1.4" }), mus("b1-motif", "mus-exo-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      V("1.3", "[intimate, deliberate] A people crushed under the whip.", "Reflects Exodus 1:11–14.", { gap: 0.6 }),
      V("1.4", "[low] A child hidden among the reeds of the river.", "Reflects Exodus 2:1–3.", { gap: 1.4 }),
    ]),
    // 02 · THE CALL (Exodus 3)
    sc("s2", "The burning bush", "EXO 3", "A voice from the fire, and the name of God.", "mountain", [mus("b2-mus", "mus-job-court", -17)], [
      S("2.1", "exo-bush", "The bush burned with fire, and was not consumed (3:2).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      G("2.2", "EXO 3:4", "[calling, majestic] Moses! Moses!", { at: "2.1.start", offset: 1.6, gap: 0.4 }),
      L("2.3", "moses", "EXO 3:4", "[startled, quiet] Here I am.", { gap: 0.4 }),
      G("2.4", "EXO 3:5", "[grave] Take off your sandals, for the place you are standing on is holy ground.", { gap: 0.6 }),
      G("2.5", "EXO 3:14", "[slow, majestic] I AM WHO I AM,", { gap: 1.4 }),
    ]),
    // 03 · CONFRONTATION (Exodus 5–12)
    sc("s3", "Let my people go", "EXO 5-12", "A king who will not listen, ten plagues and one night.", "palace-hall", [env("b3-palace", "dan-night-palace", -24, { to: "3.2" }), mus("b3-mus", "mus-job-calamity", -15, { from: "3.3" })], [
      L("3.1", "moses", "EXO 5:1", "[firm, commanding] Let my people go,", { gap: 0.4 }),
      L("3.2", "pharaoh", "EXO 5:2", "[scornful, cold] Who is the LORD, that I should listen to his voice to let Israel go?", { gap: 0.6 }),
      V("3.3", "[building] Ten plagues. And one night.", "Reflects Exodus 7–12.", { gap: 0 }),
      S("3.4", "exo-plagues", "Hail, locusts, frogs and darkness (Exodus 8–10).", { distance: "mid", gain: -3, seconds: 5.0, gap: 0.3 }),
      G("3.5", "EXO 12:13", "[low, grave] When I see the blood, I will pass over you,", { gap: 0.2 }),
      S("3.6", "exo-cry", "There was a great cry in Egypt (12:30).", { distance: "far", gain: -6, seconds: 4.0, gap: 0.6 }),
    ]),
    // 04 · DELIVERANCE (Exodus 14–15)
    sc("s4", "The sea", "EXO 14-15", "Trapped at the water — and a way through.", "open-plain-night", [env("b4-wind", "loc-kt-wind", -22), mus("b4-motif", "mus-exo-motif", -13, { skip: 30, fadeIn: 2, to: "4.4" })], [
      L("4.1", "moses", "EXO 14:13", "[urgent, commanding] Don’t be afraid. Stand still, and see the salvation of the LORD,", { gap: 0.3 }),
      S("4.2", "exo-sea", "The LORD caused the sea to go back by a strong east wind, and the waters were divided (14:21).", { distance: "near", gain: -2, seconds: 7.0, gap: 0 }),
      V("4.3", "[rising] And the sea… opened.", "Reflects Exodus 14:21–22.", { at: "4.2.start", offset: 2.0, gap: 0.6 }),
      L("4.4", "moses", "EXO 15:1", "[jubilant] I will sing to the LORD, for he has triumphed gloriously.", { gap: 1.0 }),
    ]),
    // 05 · COVENANT (Exodus 19–32)
    sc("s5", "The mountain", "EXO 19-32", "Thunder on Sinai, and a golden calf below.", "mountain", [env("b5-feast", "dan-feast", -22, { from: "5.4" })], [
      S("5.1", "exo-sinai", "Thunders and lightnings, a thick cloud, and an exceedingly loud trumpet (19:16).", { distance: "mid", gain: -3, seconds: 5.5, gap: 0 }),
      G("5.2", "EXO 20:2", "[thundering] I am the LORD your God, who brought you out of the land of Egypt, out of the house of bondage.", { at: "5.1.start", offset: 2.5, gap: 0.8 }),
      V("5.3", "[low] But at the foot of the mountain…", "Reflects Exodus 32:1–6.", { gap: 0.2 }),
      L("5.4", "people", "EXO 32:4", "[reveling, loud] These are your gods, Israel, which brought you up out of the land of Egypt.", { distance: "mid", gap: 1.4 }),
    ]),
    // 06 · GLORY (Exodus 33–40)
    sc("s6", "The glory", "EXO 33-40", "A plea to see God, and the glory that fills his dwelling.", "palace-hall", [mus("b6-motif", "mus-exo-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      L("6.1", "moses", "EXO 33:18", "[quiet, longing] Please show me your glory.", { distance: "close", gap: 0.6 }),
      G("6.2", "EXO 34:6", "[gentle, majestic] The LORD! The LORD, a merciful and gracious God, slow to anger, and abundant in loving kindness and truth,", { gap: 0.6 }),
      S("6.3", "gen-creation", "The LORD’s glory filled the tabernacle (40:34).", { distance: "far", gain: -6, seconds: 5.0, gap: 0 }),
      V("6.4", "[awed] And his glory filled the tabernacle.", "Reflects Exodus 40:34–35.", { at: "6.3.start", offset: 1.5, gap: 1.4 }),
    ]),
    closing("s7", "Exodus", "EXO 1-40", "Out of Egypt", "God hears the cry of his people — and comes to live among them.", "The book’s closing statement, reflecting Exodus 2:24–25, 29:45–46 and 40:34."),
  ],
};
