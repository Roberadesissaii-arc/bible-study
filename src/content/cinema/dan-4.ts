// Bible Cinema — Daniel 4, "The Tree and the King". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
// Daniel 4 is Nebuchadnezzar's own proclamation in the first person, so the king tells it himself; George only bridges.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_4: Episode = {
  id: "DAN-4", version: 1, title: "The Tree and the King", translation: "WEB", refs: ["DAN 4:1-37"], genre: "historical-narrative", status: "published",
  synopsis: "Nebuchadnezzar tells his own story: a dream of a great tree cut down, Daniel’s warning, a boast on the palace roof, seven times in the fields — and the day his understanding returned and he praised the King of heaven.",
  setting: "The palace of Babylon at the height of Nebuchadnezzar’s power; the open fields.",
  disclaimer: "The Tree and the King is a dramatized adaptation inspired by Daniel chapter 4. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", king: "nebuchadnezzar@cinema", daniel: "daniel@youth", voice: "support:heavenly" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "A king’s testimony", ref: "DAN 4:1-9", purpose: "The king himself begins: a frightening dream.", preset: "palace-hall",
      beds: [
        { id: "b1-night", layer: "environment", sound: "dan-night-palace", gain: -18, lead: 1.5, fadeIn: 1.5, fadeOut: 2, loop: true },
        { id: "b1-mus", layer: "music", sound: "mus-dan-wonder", gain: -18, fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Tree and the King. A dramatized adaptation, inspired by Daniel chapter four.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "line", who: "king", text: "[older, reflective] It has seemed good to me to show the signs and wonders that the Most High God has worked toward me.", cls: "scripture-exact", ref: "DAN 4:2", distance: "close" },
        { id: "1.2", kind: "line", who: "king", text: "I, Nebuchadnezzar, was at rest in my house, and flourishing in my palace. I saw a dream which made me afraid; and the thoughts on my bed and the visions of my head troubled me.", cls: "scripture-exact", ref: "DAN 4:4-5", distance: "close", gap: 1.0 },
        { id: "1.3", kind: "line", who: "king", text: "[to Daniel] Belteshazzar, master of the magicians, because I know that the spirit of the holy gods is in you and no secret troubles you, tell me the visions of my dream that I have seen, and its interpretation.", cls: "scripture-exact", ref: "DAN 4:9", distance: "near", gap: 1.0 },
      ],
    },
    {
      id: "s2", title: "The tree", ref: "DAN 4:10-18", purpose: "The dream: a great tree, and a watcher from heaven.", preset: "mountain",
      beds: [
        { id: "b2-wind", layer: "environment", sound: "loc-dan-wind", gain: -26, lead: 1, fadeIn: 2, fadeOut: 2, loop: true },
        { id: "b2-mus", layer: "music", sound: "mus-dan-wonder", gain: -16, fadeIn: 3, fadeOut: 3, duck: true, skip: 20 },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "king", text: "[remembering, awed] I saw, and behold, a tree in the middle of the earth; and its height was great. The tree grew and was strong. Its height reached to the sky and its sight to the end of all the earth.", cls: "scripture-exact", ref: "DAN 4:10-11", distance: "close" },
        { id: "2.2", kind: "line", who: "king", text: "[hushed] And behold, a holy watcher came down from the sky.", cls: "scripture-exact", ref: "DAN 4:13", distance: "close", gap: 0.8 },
        { id: "2.3", kind: "line", who: "voice", text: "[commanding, vast] Cut down the tree, and cut off its branches! Shake off its leaves and scatter its fruit!", cls: "scripture-exact", ref: "DAN 4:14", distance: "far" },
        { id: "2.4", kind: "line", who: "voice", text: "Nevertheless leave the stump of its roots in the earth, even with a band of iron and bronze, in the tender grass of the field.", cls: "scripture-exact", ref: "DAN 4:15", distance: "far" },
        { id: "2.5", kind: "line", who: "voice", text: "[grave] To the intent that the living may know that the Most High rules in the kingdom of men, and gives it to whomever he will.", cls: "scripture-exact", ref: "DAN 4:17", distance: "far", gap: 1.5 },
      ],
    },
    {
      id: "s3", title: "Daniel’s counsel", ref: "DAN 4:19-27", purpose: "Daniel, troubled, tells the king the truth — with mercy.", preset: "palace-hall",
      beds: [{ id: "b3-hall", layer: "environment", sound: "dan-palace", gain: -19, lead: 1, fadeIn: 1, fadeOut: 2, duck: true, loop: true }],
      beats: [
        { id: "3.1", kind: "narration", who: "narrator", text: "Then Daniel, whose name was Belteshazzar, was stricken mute for a while, and his thoughts troubled him.", cls: "scripture-exact", ref: "DAN 4:19", gap: 1.5 },
        { id: "3.2", kind: "line", who: "king", text: "[gently] Belteshazzar, don’t let the dream or the interpretation trouble you.", cls: "scripture-exact", ref: "DAN 4:19", distance: "near" },
        { id: "3.3", kind: "line", who: "daniel", text: "[pained, respectful] My lord, may the dream be for those who hate you, and its interpretation to your adversaries.", cls: "scripture-exact", ref: "DAN 4:19", distance: "near", gap: 0.8 },
        { id: "3.4", kind: "line", who: "daniel", text: "[steady] It is you, O king, that have grown and become strong; for your greatness has grown, and reaches to the sky, and your dominion to the end of the earth.", cls: "scripture-exact", ref: "DAN 4:22", distance: "near" },
        { id: "3.5", kind: "line", who: "daniel", text: "[grave] You will be driven from men and your dwelling shall be with the animals of the field… until you know that the Most High rules in the kingdom of men, and gives it to whomever he will.", cls: "scripture-paraphrase", ref: "DAN 4:25", why: "The heart of 4:25, shortened; the words kept are Scripture’s.", distance: "near" },
        { id: "3.6", kind: "line", who: "daniel", text: "[pleading] Therefore, O king, let my counsel be acceptable to you, and break off your sins by righteousness, and your iniquities by showing mercy to the poor.", cls: "scripture-exact", ref: "DAN 4:27", distance: "near", gap: 2.0 },
      ],
    },
    {
      id: "s4", title: "Great Babylon", ref: "DAN 4:28-33", purpose: "The boast, the voice from heaven, the fall.", preset: "open-plain-night",
      beds: [
        { id: "b4-city", layer: "environment", sound: "dan-city", gain: -20, lead: 1, to: "4.3", fadeIn: 1.5, fadeOut: 1, loop: true },
        { id: "b4-tension", layer: "music", sound: "mus-dan-tension", gain: -17, from: "4.3", fadeIn: 1, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "4.1", kind: "narration", who: "narrator", text: "At the end of twelve months he was walking in the royal palace of Babylon.", cls: "scripture-exact", ref: "DAN 4:29" },
        { id: "4.2", kind: "line", who: "king", text: "[proud, expansive] Is not this great Babylon, which I have built for the royal dwelling place by the might of my power and for the glory of my majesty?", cls: "scripture-exact", ref: "DAN 4:30", distance: "near", gap: 0.4 },
        { id: "4.3", kind: "line", who: "voice", text: "[from the sky] O King Nebuchadnezzar, to you it is spoken: The kingdom has departed from you.", cls: "scripture-exact", ref: "DAN 4:31", distance: "far" },
        { id: "4.4", kind: "narration", who: "narrator", text: "[slow] This was fulfilled the same hour on Nebuchadnezzar. He was driven from men and ate grass like oxen; and his body was wet with the dew of the sky until his hair had grown like eagles’ feathers, and his nails like birds’ claws.", cls: "scripture-exact", ref: "DAN 4:33", gap: 2.5 },
      ],
    },
    {
      id: "s5", title: "Understanding returns", ref: "DAN 4:34-37", purpose: "Humbled, restored, praising the King of heaven.", preset: "open-plain-night",
      beds: [
        { id: "b5-wind", layer: "environment", sound: "loc-dan-wind", gain: -28, fadeIn: 2, fadeOut: 3, loop: true },
        { id: "b5-faith", layer: "music", sound: "mus-dan-faith", gain: -16, fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "5.1", kind: "line", who: "king", text: "[humbled, quiet] At the end of the days I, Nebuchadnezzar, lifted up my eyes to heaven, and my understanding returned to me; and I blessed the Most High, and I praised and honored him who lives forever.", cls: "scripture-exact", ref: "DAN 4:34", distance: "close" },
        { id: "5.2", kind: "line", who: "king", text: "[firm, grateful] Now I, Nebuchadnezzar, praise and extol and honor the King of heaven; for all his works are truth, and his ways justice; and those who walk in pride he is able to abase.", cls: "scripture-exact", ref: "DAN 4:37", distance: "close", gap: 3.0 },
      ],
    },
  ],
};
