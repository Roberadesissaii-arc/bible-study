// The Big Picture — Isaiah, "Holy, Holy, Holy" (v1, 28 Nov 2026; owner: "create for all of the books"). A throne and a
// call → Scarlet made white → A child is born → Comfort → The suffering servant → New heavens and a new earth. Every
// Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized"
// with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const ISAIAH_SOUNDS = [
  motif("mus-isa-motif", 60, "Isaiah", "0–15 s: overwhelming and holy, a vast choir and deep organ-like strings, the temple shaking (holy, holy, holy). 15–30 s: tender and hopeful, a gentle melody on harp and flute (a child is born; comfort my people). 30–45 s: sorrowful and grave, a lone cello lament over a slow pulse (the suffering servant, pierced for our transgressions). 45–60 s: radiant sunrise, full orchestra and choir rising with joy (arise, shine; new heavens and a new earth)."),
  fx("isa-seraphim", "A heavenly throne room: great wings beating, a deep tremor shaking stone doorposts, the house filling with rushing smoke, voices of a vast choir far off without clear words. No music melody."),
];

export const ISAIAH_TRAILER: Episode = {
  id: "ISA-0", kind: "trailer", version: 1, title: "Holy, Holy, Holy", translation: "WEB", refs: ["ISA 1-66"], genre: "prophecy", status: "published",
  synopsis: "A prophet sees the LORD on his throne and answers, “Send me.” Judgment and comfort, a child born, a servant pierced for our sins — and new heavens and a new earth.",
  setting: "The temple in Jerusalem, in the days of Judah’s kings.",
  disclaimer: "Holy, Holy, Holy is a dramatized introduction to the book of Isaiah, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", isaiah: "isaiah@trailer", seraph: "support:heavenly" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...ISAIAH_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Isaiah", "The throne", "ISA 6", "A vision in the temple.", "heavenly", [mus("b1-motif", "mus-isa-motif", -15, { from: "1.3", fadeIn: 2, to: "1.6" })], [
      L("1.3", "isaiah", "ISA 6:1", "[awed, hushed] I saw the Lord sitting on a throne, high and lifted up; and his train filled the temple.", { gap: 0.2 }),
      S("1.4", "isa-seraphim", "The seraphim called to one another; the doorposts shook (6:2–4).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      L("1.5", "seraph", "ISA 6:3", "[immense, calling] Holy, holy, holy, is the LORD of Armies! The whole earth is full of his glory!", { at: "1.4.start", offset: 1.4, gap: 0.4 }),
      L("1.6", "isaiah", "ISA 6:5", "[trembling] Woe is me! For I am undone,", { distance: "close", space: "palace-hall", gap: 0.6 }),
      G("1.7", "ISA 6:8", "[majestic, searching] Whom shall I send, and who will go for us?", { gap: 0.5 }),
      L("1.8", "isaiah", "ISA 6:8", "[resolute] Here I am. Send me!", { distance: "close", space: "palace-hall", gap: 1.2 }),
    ]),
    sc("s2", "Scarlet", "ISA 1", "An invitation to a guilty people.", "palace-hall", [], [
      G("2.1", "ISA 1:18", "[grave, tender] Though your sins are as scarlet, they shall be as white as snow.", { gap: 1.0 }),
    ]),
    sc("s3", "A child", "ISA 9", "A light in the darkness.", "small-house", [mus("b3-motif", "mus-isa-motif", -15, { skip: 15, fadeIn: 1.5, to: "3.2" })], [
      L("3.1", "isaiah", "ISA 9:6", "[wondering, rising] For a child is born to us. A son is given to us; and the government will be on his shoulders. His name will be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace.", { gap: 0.8 }),
      G("3.2", "ISA 40:1", "[gentle] Comfort, comfort my people,", { gap: 1.2 }),
    ]),
    sc("s4", "The servant", "ISA 53", "Despised, pierced and crushed.", "dry", [env("b4-wind", "loc-kt-wind", -26), mus("b4-motif", "mus-isa-motif", -15, { skip: 30, fadeIn: 2, to: "4.3" })], [
      V("4.1", "[low] And then… a servant.", "Reflects Isaiah 52:13–53:12.", { gap: 0.3 }),
      L("4.2", "isaiah", "ISA 53:5", "[sorrowful, slow] But he was pierced for our transgressions. He was crushed for our iniquities. The punishment that brought our peace was on him; and by his wounds we are healed.", { distance: "close", gap: 0.4 }),
      L("4.3", "isaiah", "ISA 53:6", "[quiet, aching] All we like sheep have gone astray.", { distance: "close", gap: 0.4 }),
      hush("4.4", 1.0, "Silence after the servant’s suffering (sound design)."),
    ]),
    sc("s5", "Arise", "ISA 40-66", "Wings like eagles, and a new creation.", "heavenly", [mus("b5-motif", "mus-isa-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("5.1", "isaiah", "ISA 40:31", "[strong, rising] but those who wait for the LORD will renew their strength. They will mount up with wings like eagles.", { gap: 0.6 }),
      G("5.2", "ISA 65:17", "[radiant, majestic] For, behold, I create new heavens and a new earth;", { gap: 1.6 }),
    ]),
    closing("s6", "Isaiah", "ISA 1-66", "Holy, Holy, Holy", "The Holy One judges, comforts, and saves.", "The book’s closing statement, reflecting Isaiah 6:3, 40:1 and 53:5."),
  ],
};
