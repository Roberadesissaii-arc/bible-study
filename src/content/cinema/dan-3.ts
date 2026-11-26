// Bible Cinema — Daniel 3, "The Fiery Furnace". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
// (The word-for-word reading of Daniel 3 is Scripture Audio's narrated chapter — a separate experience.)
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_3: Episode = {
  id: "DAN-3", version: 1, title: "The Fiery Furnace", translation: "WEB", refs: ["DAN 3:1-30"], genre: "historical-narrative", status: "published",
  synopsis: "On the plain of Dura all the nations bow to the king’s golden image — except three young men of Judah. Before the furious king they answer: our God is able to deliver us… but if not, we will not bow.",
  setting: "The plain of Dura in the province of Babylon, and the king’s furnace.",
  disclaimer: "The Fiery Furnace is a dramatized adaptation inspired by Daniel chapter 3. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", king: "nebuchadnezzar@cinema", herald: "support:herald", chaldean: "support:chaldean", hananiah: "hananiah", mishael: "mishael", azariah: "azariah", counselor: "support:counselor" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "The golden image", ref: "DAN 3:1-7", purpose: "The empire gathered; one command; everyone bows.", preset: "open-plain-night",
      beds: [
        { id: "b1-plain", layer: "environment", sound: "dan-plain", gain: -16, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true },
        { id: "b1-mus", layer: "music", sound: "mus-dan-babylon", gain: -16, from: "1.1", to: "1.3", fadeIn: 2, fadeOut: 2, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Fiery Furnace. A dramatized adaptation, inspired by Daniel chapter three.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "narration", who: "narrator", text: "[awed, low] Nebuchadnezzar the king made an image of gold, whose height was sixty cubits and its width six cubits. He set it up in the plain of Dura, in the province of Babylon.", cls: "scripture-exact", ref: "DAN 3:1", gap: 1.0 },
        { id: "1.2", kind: "line", who: "herald", text: "[proclaiming, loud] To you it is commanded, peoples, nations, and languages, that whenever you hear the sound of the horn, flute, zither, lyre, harp, pipe, and all kinds of music, you fall down and worship the golden image that Nebuchadnezzar the king has set up.", cls: "scripture-exact", ref: "DAN 3:4-5", distance: "far", delivery: { intensity: 0.95, shout: true } },
        { id: "1.3", kind: "line", who: "herald", text: "[slower, menacing] Whoever doesn’t fall down and worship shall be cast into the middle of a burning fiery furnace the same hour.", cls: "scripture-exact", ref: "DAN 3:6", distance: "far", delivery: { intensity: 0.9, shout: true }, gap: 1.0 },
        { id: "1.4", kind: "sfx", sound: "dan-horns", cls: "action-stated", ref: "DAN 3:7", why: "The music sounded (3:7); its sound is staging.", distance: "mid" },
        { id: "1.5", kind: "sfx", sound: "dan-crowd-bow", cls: "action-stated", ref: "DAN 3:7", why: "All the peoples fell down (3:7); the sound is staging.", at: "1.4.start", offset: 3, distance: "mid" },
        { id: "1.6", kind: "line", who: "mishael", text: "[whispering, urgent] Everyone is down.", cls: "dramatized", why: "Three did not bow (3:12); their exchange is staging.", distance: "intimate", pan: -0.15 },
        { id: "1.7", kind: "line", who: "azariah", text: "[whisper, steady] Stay standing.", cls: "dramatized", why: "3:12, 3:18: they would not worship the image.", distance: "intimate", pan: 0.15, gap: 1.5 },
      ],
    },
    {
      id: "s2", title: "But if not", ref: "DAN 3:8-18", purpose: "The accusation, the king’s rage, and the answer of faith.", preset: "palace-hall",
      beds: [
        { id: "b2-plain", layer: "environment", sound: "dan-plain", gain: -22, fadeIn: 1, fadeOut: 2, duck: true, loop: true, skip: 5 },
        { id: "b2-tension", layer: "music", sound: "mus-dan-tension", gain: -17, from: "2.3", to: "2.6", fadeIn: 2, fadeOut: 1.5, duck: true },
        { id: "b2-faith", layer: "music", sound: "mus-dan-faith", gain: -18, from: "2.8", fadeIn: 4, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "chaldean", text: "[smooth, pointed] O king, live for ever! There are certain Jews whom you have appointed over the affairs of the province of Babylon: Shadrach, Meshach, and Abednego.", cls: "scripture-paraphrase", ref: "DAN 3:9-12", why: "The accusation of 3:9–12, shortened; the words kept are Scripture’s.", distance: "near" },
        { id: "2.2", kind: "line", who: "chaldean", text: "These men, O king, have not respected you. They don’t serve your gods, and don’t worship the golden image which you have set up.", cls: "scripture-exact", ref: "DAN 3:12", distance: "near" },
        { id: "2.3", kind: "narration", who: "narrator", text: "Then Nebuchadnezzar in rage and fury commanded that Shadrach, Meshach, and Abednego be brought.", cls: "scripture-exact", ref: "DAN 3:13", gap: 0.8 },
        { id: "2.4", kind: "line", who: "king", text: "[cold, dangerously calm] Is it true, Shadrach, Meshach, and Abednego, that you don’t serve my gods and you don’t worship the golden image which I have set up?", cls: "scripture-exact", ref: "DAN 3:14", distance: "near" },
        { id: "2.5", kind: "line", who: "king", text: "[leaning in] If you don’t worship, you shall be cast the same hour into the middle of a burning fiery furnace. [rising] Who is that god who will deliver you out of my hands?", cls: "scripture-exact", ref: "DAN 3:15", distance: "near", delivery: { intensity: 0.8 }, gap: 1.6 },
        { id: "2.6", kind: "line", who: "hananiah", text: "[calm, unafraid] Nebuchadnezzar, we have no need to answer you in this matter.", cls: "scripture-exact", ref: "DAN 3:16", distance: "near", pan: -0.15 },
        { id: "2.7", kind: "line", who: "mishael", text: "[steady, gathering strength] If it happens, our God whom we serve is able to deliver us from the burning fiery furnace; and he will deliver us out of your hand, O king.", cls: "scripture-exact", ref: "DAN 3:17", distance: "near", gap: 1.2 },
        { id: "2.8", kind: "line", who: "azariah", text: "[slowly, weighed] But if not, let it be known to you, O king, that we will not serve your gods or worship the golden image which you have set up.", cls: "scripture-exact", ref: "DAN 3:18", distance: "near", pan: 0.15, gap: 2.0 },
      ],
    },
    {
      id: "s3", title: "Into the furnace", ref: "DAN 3:19-23", purpose: "Fury, the furnace heated seven times, and the fall into the fire.", preset: "open-plain-night",
      beds: [
        { id: "b3-furnace", layer: "environment", sound: "dan-furnace", gain: -14, lead: 1, fadeIn: 2, fadeOut: 2, duck: true, loop: true },
        { id: "b3-tension", layer: "music", sound: "mus-dan-tension", gain: -17, fadeIn: 2, fadeOut: 3, duck: true, skip: 15 },
      ],
      beats: [
        { id: "3.1", kind: "line", who: "king", text: "[furious, shouting] Heat the furnace seven times hotter! Bind them!", cls: "scripture-paraphrase", ref: "DAN 3:19-20", why: "He commanded the furnace heated seven times more, and the men bound (3:19–20).", distance: "mid", delivery: { intensity: 1, shout: true } },
        { id: "3.2", kind: "sfx", sound: "dan-bind", cls: "action-stated", ref: "DAN 3:21", why: "They were bound (3:21); the sound is staging.", distance: "near" },
        { id: "3.3", kind: "narration", who: "narrator", text: "[intense] Therefore because the king’s commandment was urgent and the furnace exceedingly hot, the flame of the fire killed those men who took up Shadrach, Meshach, and Abednego.", cls: "scripture-exact", ref: "DAN 3:22" },
        { id: "3.4", kind: "sfx", sound: "dan-whoosh-fire", cls: "action-stated", ref: "DAN 3:22", why: "The flame killed the men who threw them in (3:22); staging.", at: "3.3.start", offset: 2.5, distance: "mid" },
        { id: "3.5", kind: "narration", who: "narrator", text: "[slow, grave] These three men, Shadrach, Meshach, and Abednego, fell down bound into the middle of the burning fiery furnace.", cls: "scripture-exact", ref: "DAN 3:23", gap: 2.5 },
      ],
    },
    {
      id: "s4", title: "The fourth man", ref: "DAN 3:24-30", purpose: "Astonishment, deliverance, and the king’s confession.", preset: "open-plain-night",
      beds: [
        { id: "b4-furnace", layer: "environment", sound: "dan-furnace", gain: -18, fadeIn: 1, to: "4.5", fadeOut: 3, duck: true, loop: true, skip: 4 },
        { id: "b4-wonder", layer: "music", sound: "mus-dan-wonder", gain: -16, from: "4.3", fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "4.1", kind: "line", who: "king", text: "[astonished, rising] Didn’t we cast three men bound into the middle of the fire?", cls: "scripture-exact", ref: "DAN 3:24", distance: "near" },
        { id: "4.2", kind: "line", who: "counselor", text: "[uncertain] True, O king.", cls: "scripture-exact", ref: "DAN 3:24", distance: "near" },
        { id: "4.3", kind: "line", who: "king", text: "[awed, hushed] Look, I see four men loose, walking in the middle of the fire, and they are unharmed. The appearance of the fourth is like a son of the gods.", cls: "scripture-exact", ref: "DAN 3:25", distance: "near", gap: 1.5 },
        { id: "4.4", kind: "line", who: "king", text: "[calling out, humbled] Shadrach, Meshach, and Abednego, you servants of the Most High God, come out, and come here!", cls: "scripture-exact", ref: "DAN 3:26", distance: "mid", delivery: { intensity: 0.85 } },
        { id: "4.5", kind: "narration", who: "narrator", text: "[amazed] The hair of their head wasn’t singed. Their pants weren’t changed. The smell of fire wasn’t even on them.", cls: "scripture-exact", ref: "DAN 3:27", gap: 1.2 },
        { id: "4.6", kind: "line", who: "king", text: "[overwhelmed, proclaiming] Blessed be the God of Shadrach, Meshach, and Abednego, who has sent his angel and delivered his servants who trusted in him… because there is no other god who is able to deliver like this.", cls: "scripture-paraphrase", ref: "DAN 3:28-29", why: "The king’s blessing (3:28) and the end of his decree (3:29), joined; the words are Scripture’s.", distance: "near" },
        { id: "4.7", kind: "narration", who: "narrator", text: "[warm, concluding] Then the king promoted Shadrach, Meshach, and Abednego in the province of Babylon.", cls: "scripture-exact", ref: "DAN 3:30", gap: 3.0 },
      ],
    },
  ],
};
