// Bible Cinema — Daniel 12, "Shine Like the Stars". Script v1 (27 Nov 2026). The end of the vision and of the book.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_12: Episode = {
  id: "DAN-12", version: 1, title: "Shine Like the Stars", translation: "WEB", refs: ["DAN 12:1-13"], genre: "prophecy", status: "published",
  synopsis: "Michael will stand up; many who sleep in the dust will awake; the wise will shine like the stars. Daniel asks how it will end — and is told to go his way, to rest, and to stand in his inheritance at the end of the days.",
  setting: "The riverbank of the vision (Daniel 10–12).",
  disclaimer: "Shine Like the Stars is a dramatized adaptation inspired by Daniel chapter 12. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", man: "support:heavenly", daniel: "daniel@old" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "A time of trouble", ref: "DAN 12:1-4", purpose: "Deliverance, resurrection, and the wise who shine.", preset: "open-plain-night",
      beds: [
        { id: "b1-river", layer: "environment", sound: "dan-river", gain: -20, lead: 2, fadeIn: 2, fadeOut: 2, duck: true, loop: true },
        { id: "b1-wonder", layer: "music", sound: "mus-dan-wonder", gain: -15, fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] Shine Like the Stars. A dramatized adaptation, inspired by Daniel chapter twelve.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "line", who: "man", text: "[grave] At that time Michael will stand up, the great prince who stands for the children of your people; and there will be a time of trouble, such as never was since there was a nation even to that same time.", cls: "scripture-exact", ref: "DAN 12:1", distance: "near" },
        { id: "1.2", kind: "line", who: "man", text: "[brighter] At that time your people will be delivered, everyone who is found written in the book.", cls: "scripture-exact", ref: "DAN 12:1", distance: "near" },
        { id: "1.3", kind: "line", who: "man", text: "Many of those who sleep in the dust of the earth will awake, some to everlasting life, and some to shame and everlasting contempt.", cls: "scripture-exact", ref: "DAN 12:2", distance: "near" },
        { id: "1.4", kind: "line", who: "man", text: "[radiant] Those who are wise will shine as the brightness of the expanse. Those who turn many to righteousness will shine as the stars forever and ever.", cls: "scripture-exact", ref: "DAN 12:3", distance: "near" },
        { id: "1.5", kind: "line", who: "man", text: "But you, Daniel, shut up the words and seal the book, even to the time of the end.", cls: "scripture-exact", ref: "DAN 12:4", distance: "near", gap: 2.0 },
      ],
    },
    {
      id: "s2", title: "Go your way", ref: "DAN 12:5-13", purpose: "How long? — and rest for Daniel.", preset: "mountain",
      beds: [
        { id: "b2-river", layer: "environment", sound: "dan-river", gain: -21, fadeIn: 1, fadeOut: 3, loop: true, skip: 7 },
        { id: "b2-faith", layer: "music", sound: "mus-dan-faith", gain: -15, from: "2.3", fadeIn: 3, fadeOut: 5, tail: 4, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "daniel", text: "[old, longing] I heard, but I didn’t understand. My lord, what will be the outcome of these things?", cls: "scripture-paraphrase", ref: "DAN 12:8", why: "12:8, in Daniel’s own words from the verse.", distance: "close" },
        { id: "2.2", kind: "line", who: "man", text: "[gentle] Go your way, Daniel; for the words are shut up and sealed until the time of the end. Many will purify themselves, and make themselves white, and be refined.", cls: "scripture-exact", ref: "DAN 12:9-10", distance: "near" },
        { id: "2.3", kind: "line", who: "man", text: "Blessed is he who waits.", cls: "scripture-exact", ref: "DAN 12:12", distance: "near", gap: 1.5 },
        { id: "2.4", kind: "line", who: "man", text: "[tender, final] But go your way until the end; for you will rest, and will stand in your inheritance at the end of the days.", cls: "scripture-exact", ref: "DAN 12:13", distance: "close", gap: 4.0 },
      ],
    },
  ],
};
