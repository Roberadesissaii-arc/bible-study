// Bible Cinema — Daniel 8, "The Ram and the Goat". Script v1 (27 Nov 2026). Prophetic vision told by Daniel; Gabriel interprets.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_8: Episode = {
  id: "DAN-8", version: 1, title: "The Ram and the Goat", translation: "WEB", refs: ["DAN 8:1-27"], genre: "prophecy", status: "published",
  synopsis: "By the river Ulai Daniel sees a two-horned ram overthrown by a goat that flies over the ground; a little horn rises against the sanctuary. Gabriel is sent to make him understand.",
  setting: "A vision: the citadel of Susa, by the river Ulai, in the third year of Belshazzar.",
  disclaimer: "The Ram and the Goat is a dramatized adaptation inspired by Daniel chapter 8. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@old", gabriel: "support:heavenly" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "By the river Ulai", ref: "DAN 8:1-12", purpose: "The ram, the goat and the little horn.", preset: "open-plain-night",
      beds: [
        { id: "b1-river", layer: "environment", sound: "dan-river", gain: -18, lead: 2, fadeIn: 2, fadeOut: 3, duck: true, loop: true },
        { id: "b1-tension", layer: "music", sound: "mus-dan-tension", gain: -17, from: "1.3", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Ram and the Goat. A dramatized adaptation, inspired by Daniel chapter eight.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "line", who: "daniel", text: "[old, remembering] I saw in the vision, and I was by the river Ulai. Then I lifted up my eyes and saw, and behold, a ram which had two horns stood before the river.", cls: "scripture-paraphrase", ref: "DAN 8:2-3", why: "8:2–3 joined; the words are Scripture’s.", distance: "close" },
        { id: "1.2", kind: "line", who: "daniel", text: "I saw the ram pushing westward, northward, and southward. No animals could stand before him.", cls: "scripture-exact", ref: "DAN 8:4", distance: "close" },
        { id: "1.3", kind: "line", who: "daniel", text: "[quickening] As I was considering, behold, a male goat came from the west over the surface of the whole earth, and didn’t touch the ground. The goat had a notable horn between his eyes.", cls: "scripture-exact", ref: "DAN 8:5", distance: "close" },
        { id: "1.4", kind: "line", who: "daniel", text: "He came to the ram… and struck the ram, and broke his two horns.", cls: "scripture-paraphrase", ref: "DAN 8:6-7", why: "8:6–7 shortened.", distance: "close" },
        { id: "1.5", kind: "line", who: "daniel", text: "[darker] Out of one of them came out a little horn which grew exceedingly great… and the place of his sanctuary was cast down.", cls: "scripture-paraphrase", ref: "DAN 8:9-11", why: "8:9–11 shortened.", distance: "close", gap: 2.0 },
      ],
    },
    {
      id: "s2", title: "Gabriel", ref: "DAN 8:15-27", purpose: "The heavenly interpreter, and a prophet overwhelmed.", preset: "mountain",
      beds: [
        { id: "b2-river", layer: "environment", sound: "dan-river", gain: -22, fadeIn: 1, fadeOut: 3, loop: true, skip: 6 },
        { id: "b2-wonder", layer: "music", sound: "mus-dan-wonder", gain: -15, fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "daniel", text: "[hushed] I heard a man’s voice between the banks of the Ulai, which called and said, Gabriel, make this man understand the vision.", cls: "scripture-paraphrase", ref: "DAN 8:16", why: "8:16; Daniel reports the voice’s words.", distance: "close" },
        { id: "2.2", kind: "line", who: "gabriel", text: "[calm, grave] Understand, son of man, for the vision belongs to the time of the end.", cls: "scripture-exact", ref: "DAN 8:17", distance: "near" },
        { id: "2.3", kind: "line", who: "gabriel", text: "The ram which you saw, that had the two horns, they are the kings of Media and Persia. The rough male goat is the king of Greece. The great horn that is between his eyes is the first king.", cls: "scripture-exact", ref: "DAN 8:20-21", distance: "near" },
        { id: "2.4", kind: "line", who: "gabriel", text: "He will also stand up against the prince of princes, but he will be broken without human hands.", cls: "scripture-exact", ref: "DAN 8:25", distance: "near" },
        { id: "2.5", kind: "line", who: "gabriel", text: "Seal up the vision, for it belongs to many days to come.", cls: "scripture-exact", ref: "DAN 8:26", distance: "near", gap: 1.5 },
        { id: "2.6", kind: "line", who: "daniel", text: "[weak, then steady] I, Daniel, fainted, and was sick for some days. Then I rose up and did the king’s business. I wondered at the vision, but no one understood it.", cls: "scripture-exact", ref: "DAN 8:27", distance: "close", gap: 3.0 },
      ],
    },
  ],
};
