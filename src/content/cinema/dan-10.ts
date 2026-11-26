// Bible Cinema — Daniel 10, "The Man Clothed in Linen". Script v1 (27 Nov 2026). Vision by the Tigris, told by Daniel.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_10: Episode = {
  id: "DAN-10", version: 1, title: "The Man Clothed in Linen", translation: "WEB", refs: ["DAN 10:1-21"], genre: "prophecy", status: "published",
  synopsis: "After three weeks of mourning, by the great river, Daniel sees a man clothed in linen with a face like lightning. His strength fails — and a hand touches him: “Greatly beloved man, don’t be afraid. Peace be to you. Be strong.”",
  setting: "The bank of the Tigris (Hiddekel), in the third year of Cyrus king of Persia.",
  disclaimer: "The Man Clothed in Linen is a dramatized adaptation inspired by Daniel chapter 10. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@old", man: "support:heavenly" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "By the great river", ref: "DAN 10:1-9", purpose: "Mourning, then an overwhelming vision.", preset: "open-plain-night",
      beds: [
        { id: "b1-river", layer: "environment", sound: "dan-river", gain: -17, lead: 2, fadeIn: 2, fadeOut: 3, duck: true, loop: true },
        { id: "b1-wonder", layer: "music", sound: "mus-dan-wonder", gain: -16, from: "1.3", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Man Clothed in Linen. A dramatized adaptation, inspired by Daniel chapter ten.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "line", who: "daniel", text: "[old, weary] In those days I, Daniel, was mourning three whole weeks. I ate no pleasant food. No meat or wine came into my mouth.", cls: "scripture-exact", ref: "DAN 10:2-3", distance: "close" },
        { id: "1.2", kind: "line", who: "daniel", text: "[hushed] I lifted up my eyes and looked, and behold, there was a man clothed in linen, whose waist was adorned with pure gold of Uphaz.", cls: "scripture-exact", ref: "DAN 10:5", distance: "close" },
        { id: "1.3", kind: "line", who: "daniel", text: "[awed] His face as the appearance of lightning, and his eyes as flaming torches. His arms and his feet were like burnished bronze. The voice of his words was like the voice of a multitude.", cls: "scripture-exact", ref: "DAN 10:6", distance: "close" },
        { id: "1.4", kind: "line", who: "daniel", text: "[faltering] So I was left alone and saw this great vision. No strength remained in me.", cls: "scripture-exact", ref: "DAN 10:8", distance: "close", gap: 2.0 },
      ],
    },
    {
      id: "s2", title: "Greatly beloved", ref: "DAN 10:10-21", purpose: "A touch, strength given, and the unseen conflict.", preset: "mountain",
      beds: [
        { id: "b2-river", layer: "environment", sound: "dan-river", gain: -22, fadeIn: 1, fadeOut: 3, loop: true, skip: 5 },
        { id: "b2-faith", layer: "music", sound: "mus-dan-faith", gain: -16, from: "2.3", fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "man", text: "[calm, luminous] Daniel, you greatly beloved man, understand the words that I speak to you, and stand upright, for I have been sent to you, now.", cls: "scripture-exact", ref: "DAN 10:11", distance: "near" },
        { id: "2.2", kind: "line", who: "man", text: "Don’t be afraid, Daniel; for from the first day that you set your heart to understand, and to humble yourself before your God, your words were heard. I have come for your words’ sake.", cls: "scripture-exact", ref: "DAN 10:12", distance: "near" },
        { id: "2.3", kind: "line", who: "man", text: "[grave] But the prince of the kingdom of Persia withstood me twenty-one days; but, behold, Michael, one of the chief princes, came to help me.", cls: "scripture-exact", ref: "DAN 10:13", distance: "near" },
        { id: "2.4", kind: "line", who: "daniel", text: "[breathless] My lord, by reason of the vision my sorrows have overtaken me, and I retain no strength.", cls: "scripture-exact", ref: "DAN 10:16", distance: "close", gap: 0.8 },
        { id: "2.5", kind: "line", who: "man", text: "[gentle, firm] Greatly beloved man, don’t be afraid. Peace be to you. Be strong. Yes, be strong.", cls: "scripture-exact", ref: "DAN 10:19", distance: "close", gap: 1.0 },
        { id: "2.6", kind: "line", who: "daniel", text: "[strengthened] Let my lord speak, for you have strengthened me.", cls: "scripture-exact", ref: "DAN 10:19", distance: "close", gap: 3.0 },
      ],
    },
  ],
};
