// Bible Cinema — Daniel 2, "The Dream of the King". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_2: Episode = {
  id: "DAN-2", version: 1, title: "The Dream of the King", translation: "WEB", refs: ["DAN 2:1-49"], genre: "historical-narrative", status: "published",
  synopsis: "Nebuchadnezzar demands that his wise men tell him his dream — or die. Daniel asks for time, prays with his friends, and the secret is revealed: a great image of gold, silver, bronze, iron and clay, and a stone that becomes a mountain.",
  setting: "The palace of Nebuchadnezzar in Babylon, in the second year of his reign.",
  disclaimer: "The Dream of the King is a dramatized adaptation inspired by Daniel chapter 2. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@youth", king: "nebuchadnezzar@cinema", chaldean: "support:chaldean", arioch: "support:arioch", hananiah: "hananiah" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "A dream that troubles a king", ref: "DAN 2:1-13", purpose: "An impossible demand and a death sentence.", preset: "palace-hall",
      beds: [
        { id: "b1-night", layer: "environment", sound: "dan-night-palace", gain: -18, lead: 1.5, to: "1.2", fadeIn: 1.5, fadeOut: 1, loop: true },
        { id: "b1-hall", layer: "environment", sound: "dan-palace", gain: -18, from: "1.3", fadeIn: 1, fadeOut: 2, duck: true, loop: true },
        { id: "b1-tension", layer: "music", sound: "mus-dan-tension", gain: -17, from: "1.5", fadeIn: 2, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Dream of the King. A dramatized adaptation, inspired by Daniel chapter two.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "sfx", sound: "dan-wake", cls: "action-interpreted", why: "His sleep went from him (2:1); the waking is staging.", distance: "close" },
        { id: "1.2", kind: "narration", who: "narrator", text: "In the second year of the reign of Nebuchadnezzar, Nebuchadnezzar dreamed dreams; and his spirit was troubled, and his sleep went from him.", cls: "scripture-exact", ref: "DAN 2:1", gap: 0.8 },
        { id: "1.3", kind: "sfx", sound: "dan-gong", cls: "action-interpreted", why: "The wise men are called in (2:2); staging.", distance: "mid" },
        { id: "1.4", kind: "line", who: "king", text: "[strained, low] I have dreamed a dream, and my spirit is troubled to know the dream.", cls: "scripture-exact", ref: "DAN 2:3", distance: "mid" },
        { id: "1.5", kind: "line", who: "chaldean", text: "[smooth, bowing] O king, live forever! Tell your servants the dream, and we will show the interpretation.", cls: "scripture-exact", ref: "DAN 2:4", distance: "near" },
        { id: "1.6", kind: "line", who: "king", text: "[cold, dangerous] The thing has gone from me. If you don’t make known to me the dream and its interpretation, you will be cut in pieces, and your houses will be made a dunghill.", cls: "scripture-exact", ref: "DAN 2:5", distance: "mid", delivery: { intensity: 0.75 } },
        { id: "1.7", kind: "line", who: "chaldean", text: "[nervous] Let the king tell his servants the dream, and we will show the interpretation.", cls: "scripture-exact", ref: "DAN 2:7", distance: "near" },
        { id: "1.8", kind: "line", who: "king", text: "[rising anger] I know of a certainty that you are trying to gain time, because you see the thing has gone from me.", cls: "scripture-exact", ref: "DAN 2:8", distance: "mid", delivery: { intensity: 0.8 } },
        { id: "1.9", kind: "line", who: "chaldean", text: "[desperate] There is not a man on the earth who can show the king’s matter… there is no other who can show it before the king except the gods, whose dwelling is not with flesh.", cls: "scripture-paraphrase", ref: "DAN 2:10-11", why: "Their answer in 2:10–11, shortened; the words kept are Scripture’s.", distance: "near" },
        { id: "1.10", kind: "line", who: "king", text: "[shouting] Enough! Destroy them. All of them!", cls: "dramatized", why: "He commanded that all the wise men of Babylon be destroyed (2:12).", distance: "mid", delivery: { intensity: 1, shout: true } },
        { id: "1.11", kind: "sfx", sound: "dan-guards-run", cls: "action-interpreted", why: "The decree went out (2:13); staging.", distance: "mid" },
        { id: "1.12", kind: "narration", who: "narrator", text: "So the decree went out, and the wise men were to be slain. They sought Daniel and his companions to be slain.", cls: "scripture-exact", ref: "DAN 2:13", gap: 1.2 },
      ],
    },
    {
      id: "s2", title: "A secret revealed in the night", ref: "DAN 2:14-23", purpose: "Daniel’s calm counsel, prayer with his friends, and his blessing of God.", preset: "small-house",
      beds: [
        { id: "b2-city", layer: "environment", sound: "dan-city", gain: -20, lead: 1, to: "2.3", fadeIn: 1, fadeOut: 1, duck: true, loop: true },
        { id: "b2-room", layer: "environment", sound: "loc-dan-room", gain: -28, from: "2.4", fadeIn: 1, loop: true },
        { id: "b2-wind", layer: "environment", sound: "loc-dan-wind", gain: -30, from: "2.6", fadeIn: 2, fadeOut: 2, loop: true },
        { id: "b2-faith", layer: "music", sound: "mus-dan-faith", gain: -17, from: "2.6", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "daniel", text: "[calm, careful] Why is the decree so urgent from the king?", cls: "scripture-exact", ref: "DAN 2:15", why: "Spoken to Arioch, the captain of the guard (2:14).", distance: "near" },
        { id: "2.2", kind: "line", who: "arioch", text: "[blunt] He dreamed a dream and will not tell it. No one can tell it to him. So every wise man in Babylon dies — you with them.", cls: "scripture-paraphrase", ref: "DAN 2:15", why: "Arioch made the thing known to Daniel (2:15).", distance: "near" },
        { id: "2.3", kind: "narration", who: "narrator", text: "Daniel went in, and desired of the king that he would appoint him a time, and he would show the king the interpretation.", cls: "scripture-exact", ref: "DAN 2:16", gap: 1.0 },
        { id: "2.4", kind: "line", who: "daniel", text: "[low, urgent] Pray with me. Ask the God of heaven for mercy concerning this secret.", cls: "scripture-paraphrase", ref: "DAN 2:17-18", why: "He made it known to his companions, that they would desire mercies of the God of heaven (2:17–18).", distance: "close" },
        { id: "2.5", kind: "line", who: "hananiah", text: "[quietly] Then we pray.", cls: "dramatized", why: "Their shared prayer (2:18); no claim.", distance: "close", pan: 0.15, gap: 2.5 },
        { id: "2.6", kind: "narration", who: "narrator", text: "[hushed] Then the secret was revealed to Daniel in a vision of the night. Then Daniel blessed the God of heaven.", cls: "scripture-exact", ref: "DAN 2:19", gap: 1.0 },
        { id: "2.7", kind: "line", who: "daniel", text: "[in awe, softly] Blessed be the name of God forever and ever; for wisdom and might are his.", cls: "scripture-exact", ref: "DAN 2:20", distance: "close" },
        { id: "2.8", kind: "line", who: "daniel", text: "He changes the times and the seasons. He removes kings and sets up kings. He gives wisdom to the wise, and knowledge to those who have understanding. He reveals the deep and secret things. He knows what is in the darkness, and the light dwells with him.", cls: "scripture-exact", ref: "DAN 2:21-22", distance: "close", gap: 1.5 },
      ],
    },
    {
      id: "s3", title: "The great image", ref: "DAN 2:24-45", purpose: "Daniel before the king: the dream told, and its meaning.", preset: "palace-hall",
      beds: [
        { id: "b3-hall", layer: "environment", sound: "dan-palace", gain: -19, lead: 1, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true },
        { id: "b3-wonder", layer: "music", sound: "mus-dan-wonder", gain: -16, from: "3.5", fadeIn: 3, fadeOut: 4, duck: true },
      ],
      beats: [
        { id: "3.1", kind: "sfx", sound: "dan-doors", cls: "action-interpreted", why: "Arioch brought Daniel in before the king in haste (2:25); staging.", distance: "mid" },
        { id: "3.2", kind: "line", who: "arioch", text: "[hurried] I have found a man of the children of the captivity of Judah who will make known to the king the interpretation.", cls: "scripture-exact", ref: "DAN 2:25", distance: "near" },
        { id: "3.3", kind: "line", who: "king", text: "[searching] Are you able to make known to me the dream which I have seen, and its interpretation?", cls: "scripture-exact", ref: "DAN 2:26", distance: "mid" },
        { id: "3.4", kind: "line", who: "daniel", text: "[steady] The secret which the king has demanded can’t be shown to the king by wise men, enchanters, magicians, or soothsayers; but there is a God in heaven who reveals secrets.", cls: "scripture-exact", ref: "DAN 2:27-28", distance: "near" },
        { id: "3.5", kind: "line", who: "daniel", text: "[slow, vivid] You, O king, saw, and behold, a great image. This image, which was mighty, and whose brightness was excellent, stood before you; and its appearance was terrifying.", cls: "scripture-exact", ref: "DAN 2:31", distance: "near" },
        { id: "3.6", kind: "line", who: "daniel", text: "As for this image, its head was of fine gold, its chest and its arms of silver, its belly and its thighs of bronze, its legs of iron, its feet part of iron and part of clay.", cls: "scripture-exact", ref: "DAN 2:32-33", distance: "near" },
        { id: "3.7", kind: "line", who: "king", text: "[sharp breath] Yes…", cls: "dramatized", why: "The king recognises his dream (implied by 2:46–47).", distance: "mid", gap: 0.6 },
        { id: "3.8", kind: "line", who: "daniel", text: "You saw until a stone was cut out without hands, which struck the image on its feet that were of iron and clay, and broke them in pieces.", cls: "scripture-exact", ref: "DAN 2:34", distance: "near" },
        { id: "3.9", kind: "line", who: "daniel", text: "[rising] The stone that struck the image became a great mountain and filled the whole earth.", cls: "scripture-exact", ref: "DAN 2:35", distance: "near", gap: 1.2 },
        { id: "3.10", kind: "line", who: "daniel", text: "[respectful] You are the head of gold. After you, another kingdom will arise that is inferior to you…", cls: "scripture-exact", ref: "DAN 2:38-39", distance: "near" },
        { id: "3.11", kind: "line", who: "daniel", text: "[solemn] In the days of those kings the God of heaven will set up a kingdom which will never be destroyed, nor will its sovereignty be left to another people; but it will break in pieces and consume all these kingdoms, and it will stand forever.", cls: "scripture-exact", ref: "DAN 2:44", distance: "near" },
        { id: "3.12", kind: "line", who: "daniel", text: "The dream is certain, and its interpretation sure.", cls: "scripture-exact", ref: "DAN 2:45", distance: "near", gap: 1.5 },
      ],
    },
    {
      id: "s4", title: "The God of gods", ref: "DAN 2:46-49", purpose: "The king’s response, and Daniel raised up.", preset: "palace-hall",
      beds: [
        { id: "b4-hall", layer: "environment", sound: "dan-palace", gain: -19, fadeIn: 1, fadeOut: 3, duck: true, loop: true },
        { id: "b4-mus", layer: "music", sound: "mus-dan-babylon", gain: -17, from: "4.3", fadeIn: 2, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "4.1", kind: "narration", who: "narrator", text: "Then King Nebuchadnezzar fell on his face, worshiped Daniel, and commanded that they should offer an offering and sweet odors to him.", cls: "scripture-exact", ref: "DAN 2:46" },
        { id: "4.2", kind: "line", who: "king", text: "[shaken, humbled] Of a truth your God is the God of gods, and the Lord of kings, and a revealer of secrets, since you have been able to reveal this secret.", cls: "scripture-exact", ref: "DAN 2:47", distance: "near" },
        { id: "4.3", kind: "narration", who: "narrator", text: "[warm, concluding] Then the king made Daniel great and gave him many great gifts, and made him rule over the whole province of Babylon and to be chief governor over all the wise men of Babylon.", cls: "scripture-exact", ref: "DAN 2:48", gap: 3.0 },
      ],
    },
  ],
};
