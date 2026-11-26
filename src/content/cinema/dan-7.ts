// Bible Cinema — Daniel 7, "Four Beasts and the Son of Man". Script v1 (27 Nov 2026). Prophetic vision: Daniel tells
// it in the first person (as the chapter does); a narrated, sound-designed vision rather than an invented plot.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_7: Episode = {
  id: "DAN-7", version: 1, title: "Four Beasts and the Son of Man", translation: "WEB", refs: ["DAN 7:1-28"], genre: "prophecy", status: "published",
  synopsis: "Old Daniel recounts a night vision: four great beasts rise from a storm-churned sea; thrones are set and the Ancient of Days takes his seat; and one like a son of man receives an everlasting kingdom.",
  setting: "Babylon, in the first year of Belshazzar; a vision by night.",
  disclaimer: "Four Beasts and the Son of Man is a dramatized adaptation inspired by Daniel chapter 7. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@old", angel: "support:heavenly" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "The great sea", ref: "DAN 7:1-8", purpose: "The four beasts rise.", preset: "open-plain-night",
      beds: [
        { id: "b1-sea", layer: "environment", sound: "dan-sea-storm", gain: -16, lead: 2, from: "1.2", fadeIn: 2, fadeOut: 3, duck: true, loop: true },
        { id: "b1-tension", layer: "music", sound: "mus-dan-tension", gain: -17, from: "1.3", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] Four Beasts and the Son of Man. A dramatized adaptation, inspired by Daniel chapter seven.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "narration", who: "narrator", text: "In the first year of Belshazzar king of Babylon, Daniel had a dream and visions of his head while on his bed.", cls: "scripture-exact", ref: "DAN 7:1", gap: 1.0 },
        { id: "1.2", kind: "line", who: "daniel", text: "[old, hushed] I saw in my vision by night, and, behold, the four winds of the sky broke out on the great sea. Four great animals came up from the sea, different from one another.", cls: "scripture-exact", ref: "DAN 7:2-3", distance: "close" },
        { id: "1.3", kind: "line", who: "daniel", text: "The first was like a lion, and had eagle’s wings… another, a second, like a bear… another, like a leopard, which had on its back four wings of a bird.", cls: "scripture-paraphrase", ref: "DAN 7:4-6", why: "The first three beasts of 7:4–6, shortened; the words kept are Scripture’s.", distance: "close" },
        { id: "1.4", kind: "line", who: "daniel", text: "[dread] After this I saw in the night visions, and, behold, there was a fourth animal, awesome, powerful, and exceedingly strong. It had great iron teeth.", cls: "scripture-exact", ref: "DAN 7:7", distance: "close" },
        { id: "1.5", kind: "line", who: "daniel", text: "It had ten horns… and behold, there came up among them another horn, a little one… and a mouth speaking arrogantly.", cls: "scripture-paraphrase", ref: "DAN 7:7-8", why: "7:7–8, shortened.", distance: "close", gap: 2.0 },
      ],
    },
    {
      id: "s2", title: "The Ancient of Days", ref: "DAN 7:9-14", purpose: "The heavenly court, and the everlasting kingdom.", preset: "palace-hall",
      beds: [{ id: "b2-wonder", layer: "music", sound: "mus-dan-wonder", gain: -14, lead: 1, fadeIn: 4, fadeOut: 4, duck: true }],
      beats: [
        { id: "2.1", kind: "line", who: "daniel", text: "[awed, slow] I watched until thrones were placed, and one who was Ancient of Days sat. His clothing was white as snow, and the hair of his head like pure wool. His throne was fiery flames, and its wheels burning fire.", cls: "scripture-exact", ref: "DAN 7:9", distance: "close" },
        { id: "2.2", kind: "line", who: "daniel", text: "Thousands of thousands ministered to him. Ten thousand times ten thousand stood before him. The judgment was set. The books were opened.", cls: "scripture-exact", ref: "DAN 7:10", distance: "close", gap: 2.0 },
        { id: "2.3", kind: "line", who: "daniel", text: "[reverent] I saw in the night visions, and behold, there came with the clouds of the sky one like a son of man, and he came even to the Ancient of Days, and they brought him near before him.", cls: "scripture-exact", ref: "DAN 7:13", distance: "close" },
        { id: "2.4", kind: "line", who: "daniel", text: "Dominion was given him, and glory, and a kingdom, that all the peoples, nations, and languages should serve him. His dominion is an everlasting dominion, which will not pass away, and his kingdom one that will not be destroyed.", cls: "scripture-exact", ref: "DAN 7:14", distance: "close", gap: 2.5 },
      ],
    },
    {
      id: "s3", title: "The interpretation", ref: "DAN 7:15-28", purpose: "One standing by explains; Daniel keeps the matter in his heart.", preset: "mountain",
      beds: [
        { id: "b3-wind", layer: "environment", sound: "loc-dan-wind", gain: -26, lead: 1, fadeIn: 2, fadeOut: 3, loop: true },
        { id: "b3-faith", layer: "music", sound: "mus-dan-faith", gain: -17, from: "3.3", fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "3.1", kind: "line", who: "daniel", text: "[troubled] As for me, Daniel, my spirit was grieved within my body, and the visions of my head troubled me. I came near to one of those who stood by, and asked him the truth concerning all this.", cls: "scripture-exact", ref: "DAN 7:15-16", distance: "close" },
        { id: "3.2", kind: "line", who: "angel", text: "[calm, luminous] These great animals, which are four, are four kings, who will arise out of the earth. But the saints of the Most High will receive the kingdom, and possess the kingdom forever, even forever and ever.", cls: "scripture-exact", ref: "DAN 7:17-18", distance: "near" },
        { id: "3.3", kind: "line", who: "angel", text: "The kingdom and the dominion, and the greatness of the kingdoms under the whole sky, will be given to the people of the saints of the Most High. His kingdom is an everlasting kingdom, and all dominions will serve and obey him.", cls: "scripture-exact", ref: "DAN 7:27", distance: "near", gap: 1.5 },
        { id: "3.4", kind: "line", who: "daniel", text: "[quiet, closing] Here is the end of the matter. As for me, Daniel, my thoughts troubled me greatly, and my face was changed in me; but I kept the matter in my heart.", cls: "scripture-exact", ref: "DAN 7:28", distance: "close", gap: 3.0 },
      ],
    },
  ],
};
