// Bible Cinema — Daniel 11, "Kings of the North and South". Script v1 (27 Nov 2026). A long prophecy of kings: the
// messenger’s words (shortened, never added to) over a sound-designed backdrop of empires. No invented plot.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_11: Episode = {
  id: "DAN-11", version: 1, title: "Kings of the North and South", translation: "WEB", refs: ["DAN 11:1-45"], genre: "prophecy", status: "published",
  synopsis: "The man in linen unfolds the rise and fall of kings — Persia, a mighty king whose kingdom is divided, and the long wars of north and south — and a proud king who exalts himself, yet “will come to his end, and no one will help him.”",
  setting: "The vision by the Tigris continues (Daniel 10–12).",
  disclaimer: "Kings of the North and South is a dramatized adaptation inspired by Daniel chapter 11. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", man: "support:heavenly", daniel: "daniel@old" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "Empires rise and fall", ref: "DAN 11:2-20", purpose: "Persia, a mighty king, a divided kingdom, north and south.", preset: "open-plain-night",
      beds: [
        { id: "b1-wind", layer: "environment", sound: "loc-dan-wind", gain: -24, lead: 2, fadeIn: 2, fadeOut: 2, loop: true },
        { id: "b1-tension", layer: "music", sound: "mus-dan-tension", gain: -16, fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] Kings of the North and South. A dramatized adaptation, inspired by Daniel chapter eleven.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "line", who: "man", text: "[grave, measured] Now I will show you the truth. Behold, three more kings will stand up in Persia. The fourth will be far richer than all of them.", cls: "scripture-exact", ref: "DAN 11:2", distance: "near" },
        { id: "1.2", kind: "line", who: "man", text: "A mighty king will stand up, who will rule with great dominion, and do according to his will. When he stands up, his kingdom will be broken and will be divided toward the four winds of the sky.", cls: "scripture-exact", ref: "DAN 11:3-4", distance: "near" },
        { id: "1.3", kind: "narration", who: "narrator", text: "[low] Then the messenger tells of the long wars between the king of the north and the king of the south: alliances made and broken, armies that overflow and pass through, fortresses taken and lost.", cls: "scripture-paraphrase", ref: "DAN 11:5-20", why: "A summary of 11:5–20 (named as a summary), adding nothing to it.", gap: 1.5 },
      ],
    },
    {
      id: "s2", title: "A contemptible king", ref: "DAN 11:21-45", purpose: "The proud king, the faithful who stand, and his end.", preset: "palace-hall",
      beds: [
        { id: "b2-wind", layer: "environment", sound: "loc-dan-wind", gain: -26, fadeIn: 1, fadeOut: 3, loop: true },
        { id: "b2-wonder", layer: "music", sound: "mus-dan-wonder", gain: -16, from: "2.3", fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "man", text: "In his place a contemptible person will stand up, to whom they had not given the honor of the kingdom; but he will come in a time of security, and will obtain the kingdom by flatteries.", cls: "scripture-exact", ref: "DAN 11:21", distance: "near" },
        { id: "2.2", kind: "line", who: "man", text: "[darker] Forces from him will profane the sanctuary, even the fortress, and will take away the continual burnt offering. Then they will set up the abomination that makes desolate.", cls: "scripture-exact", ref: "DAN 11:31", distance: "near" },
        { id: "2.3", kind: "line", who: "man", text: "[firm, hopeful] But the people who know their God will be strong and take action. Those who are wise among the people will instruct many.", cls: "scripture-paraphrase", ref: "DAN 11:32-33", why: "11:32–33 joined; the words are Scripture’s.", distance: "near" },
        { id: "2.4", kind: "line", who: "man", text: "The king will do according to his will. He will exalt himself and magnify himself above every god, and will speak marvelous things against the God of gods.", cls: "scripture-exact", ref: "DAN 11:36", distance: "near" },
        { id: "2.5", kind: "line", who: "man", text: "[slow, final] Yet he will come to his end, and no one will help him.", cls: "scripture-exact", ref: "DAN 11:45", distance: "near", gap: 3.0 },
      ],
    },
  ],
};
