// The Big Picture — Lamentations, "New Every Morning" (v1, 28 Nov 2026; owner: "create for all of the books"). Five
// laments over a burned city, so a quiet, grieving trailer: A city alone → Is it nothing to you? → Wormwood → Hope
// remembered → Turn us back. Every Scripture line is word for word from the WEB (checked by the validator); the
// trailer voice's lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, V, closing, env, hush, motif, mus, opening, sc } from "./trailer-kit";

const LAMENTATIONS_SOUNDS = [
  motif("mus-lam-motif", 60, "Lamentations", "0–15 s: desolate and hollow, a single low ney phrase over wind-like silence (a city sitting alone). 15–30 s: a sobbing lament, slow strings in a minor key with long sighs (is it nothing to you, all you who pass by?). 30–45 s: the lament thins to almost nothing, then a soft warm chord appears like first light (this I recall to mind; therefore I have hope). 45–60 s: a gentle, steady hymn-like melody, humble and hopeful, ending unresolved and prayerful (great is your faithfulness; renew our days)."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const LAMENTATIONS_TRAILER: Episode = {
  id: "LAM-0", kind: "trailer", version: 2, title: "New Every Morning", translation: "WEB", refs: ["LAM 1-5"], genre: "poetry", status: "published",
  synopsis: "Five laments over Jerusalem in ruins — grief poured out without holding back, and in the middle of it, mercies that are new every morning.",
  setting: "The ruins of Jerusalem after its fall.",
  disclaimer: "New Every Morning is a dramatized introduction to the book of Lamentations, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", mourner: "support:mourner", zion: "support:daughter-zion" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...LAMENTATIONS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Lamentations", "Alone", "LAM 1", "A city in ruins.", "dry", [env("b1-wind", "loc-kt-wind", -22, { from: "1.3" }), mus("b1-motif", "mus-lam-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "LAM 1:1", "[hushed, grieving] How the city sits solitary, that was full of people! She has become as a widow,", { gap: 0.6 }),
      V("1.4", "[low] Jerusalem. Burned. Empty. And five songs of grief.", "Reflects Lamentations 1–5 after the fall of 586 BC.", { gap: 1.2 }),
    ]),
    sc("s2", "Sorrow", "LAM 1", "The city cries out to those passing by.", "city-street-stone", [env("b2-wind", "loc-kt-wind", -26), mus("b2-motif", "mus-lam-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      L("2.1", "zion", "LAM 1:12", "[weeping, pleading] Is it nothing to you, all you who pass by? Look, and see if there is any sorrow like my sorrow,", { distance: "mid", gap: 1.2 }),
    ]),
    sc("s3", "Wormwood", "LAM 3", "A man who has seen affliction.", "small-house", [env("b3-room", "loc-kt-room", -27)], [
      L("3.1", "mourner", "LAM 3:19", "[low, bitter] Remember my affliction and my misery, the wormwood and the bitterness.", { distance: "close", gap: 0.4 }),
      hush("3.2", 1.4, "A long silence in the middle of the grief (sound design)."),
    ]),
    sc("s4", "Hope", "LAM 3", "In the very centre of the book.", "small-house", [mus("b4-motif", "mus-lam-motif", -15, { skip: 30, fadeIn: 2.5, to: "4.3" })], [
      L("4.1", "mourner", "LAM 3:21", "[quiet, turning] This I recall to my mind; therefore I have hope.", { distance: "close", gap: 0.6 }),
      L("4.2", "mourner", "LAM 3:22-23", "[warm, steady] It is because of the LORD’s loving kindnesses that we are not consumed, because his mercies don’t fail. They are new every morning. Great is your faithfulness.", { distance: "close", gap: 0.6 }),
      L("4.3", "mourner", "LAM 3:24", "[soft, sure] The LORD is my portion, says my soul. Therefore I will hope in him.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s5", "Turn us", "LAM 5", "The last prayer.", "dry", [mus("b5-motif", "mus-lam-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("5.1", "zion", "LAM 5:21", "[praying, tender] Turn us to yourself, LORD, and we will be turned. Renew our days as of old.", { distance: "mid", gap: 1.6 }),
    ]),
    closing("s6", "Lamentations", "LAM 1-5", "New Every Morning", "Even in ruins, his mercies do not fail.", "The book’s closing statement, reflecting Lamentations 3:22–23."),
  ],
};
