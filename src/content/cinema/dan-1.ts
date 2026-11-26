// Bible Cinema — Daniel 1, "The King's Table". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_1: Episode = {
  id: "DAN-1", version: 1, title: "The King’s Table", translation: "WEB", refs: ["DAN 1:1-21"], genre: "historical-narrative", status: "published",
  synopsis: "Jerusalem falls and young captives from Judah are taken to Babylon to serve the king. Daniel and his three friends are given new names — but Daniel resolves not to defile himself with the king’s food, and asks for ten days.",
  setting: "Jerusalem under siege (about 605 BC), then the palace of Nebuchadnezzar in Babylon.",
  disclaimer: "The King’s Table is a dramatized adaptation inspired by Daniel chapter 1. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", daniel: "daniel@youth", hananiah: "hananiah", mishael: "mishael", azariah: "azariah", ashpenaz: "support:ashpenaz", steward: "support:steward", king: "nebuchadnezzar@cinema" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "Jerusalem falls", ref: "DAN 1:1-2", purpose: "The disaster that begins the book: siege, defeat, the temple vessels carried away.", preset: "open-plain-night",
      beds: [{ id: "b1-siege", layer: "environment", sound: "dan-siege", gain: -14, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true }],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The King’s Table. A dramatized adaptation, inspired by Daniel chapter one.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "narration", who: "narrator", text: "[low, grave] In the third year of the reign of Jehoiakim king of Judah, Nebuchadnezzar king of Babylon came to Jerusalem and besieged it.", cls: "scripture-exact", ref: "DAN 1:1", gap: 1.2 },
        { id: "1.2", kind: "sfx", sound: "dan-chest", cls: "action-interpreted", why: "The vessels of the house of God were taken (1:2); the packing is staging.", distance: "near" },
        { id: "1.3", kind: "narration", who: "narrator", text: "The Lord gave Jehoiakim king of Judah into his hand, with some of the vessels of the house of God; and he carried them into the land of Shinar to the house of his god.", cls: "scripture-exact", ref: "DAN 1:2", gap: 0.8 },
        { id: "1.4", kind: "sfx", sound: "dan-captives-road", cls: "action-interpreted", why: "Captives of Judah brought to Babylon (1:3–6); the journey is staging.", distance: "far", gap: 1.0 },
      ],
    },
    {
      id: "s2", title: "Chosen for the palace", ref: "DAN 1:3-7", purpose: "Four young men of Judah chosen, given Babylon’s learning — and new names.", preset: "palace-hall",
      beds: [
        { id: "b2-palace", layer: "environment", sound: "dan-palace", gain: -18, lead: 1, fadeIn: 1.5, fadeOut: 1.5, duck: true, loop: true },
        { id: "b2-mus", layer: "music", sound: "mus-dan-babylon", gain: -16, from: "2.1", fadeIn: 2, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "2.0", kind: "sfx", sound: "dan-doors", cls: "action-interpreted", why: "Entering the palace; staging.", distance: "mid" },
        { id: "2.1", kind: "narration", who: "narrator", text: "The king spoke to Ashpenaz, the master of his eunuchs, that he should bring in some of the children of Israel, even of the royal offspring and of the nobles:", cls: "scripture-exact", ref: "DAN 1:3" },
        { id: "2.2", kind: "line", who: "ashpenaz", text: "[measured, inspecting] Young. No defect. Quick of mind… These will stand in the king’s palace.", cls: "scripture-paraphrase", ref: "DAN 1:4", why: "The king’s requirements for the youths (1:4).", distance: "near" },
        { id: "2.3", kind: "line", who: "ashpenaz", text: "[formal] Three years you will learn the language of the Chaldeans. You will eat from the king’s own table, and drink his wine.", cls: "scripture-paraphrase", ref: "DAN 1:4-5", why: "The learning, the daily portion and the three years (1:4–5).", distance: "near" },
        { id: "2.4", kind: "narration", who: "narrator", text: "Now among these of the children of Judah were Daniel, Hananiah, Mishael, and Azariah.", cls: "scripture-exact", ref: "DAN 1:6", gap: 0.6 },
        { id: "2.5", kind: "line", who: "ashpenaz", text: "[pointing to each] You will be Belteshazzar. You… Shadrach. You, Meshach. And you — Abednego.", cls: "scripture-paraphrase", ref: "DAN 1:7", why: "He gave them names (1:7); the order follows the verse.", distance: "near", gap: 0.8 },
        { id: "2.6", kind: "line", who: "azariah", text: "[under his breath] Abednego…", cls: "dramatized", why: "Reaction to the new name; no claim.", distance: "close", pan: 0.15, gap: 1.0 },
      ],
    },
    {
      id: "s3", title: "Ten days", ref: "DAN 1:8-16", purpose: "Daniel’s quiet resolve, a careful request, and a test.", preset: "small-house",
      beds: [
        { id: "b3-dining", layer: "environment", sound: "dan-dining", gain: -18, lead: 1, to: "3.9", fadeIn: 1.5, fadeOut: 1.5, duck: true, loop: true },
        { id: "b3-room", layer: "environment", sound: "loc-dan-room", gain: -30, from: "3.10", fadeIn: 1, loop: true },
        { id: "b3-faith", layer: "music", sound: "mus-dan-faith", gain: -18, from: "3.1", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "3.1", kind: "line", who: "mishael", text: "[low] Daniel… the meat is from the king’s table. Offered to his gods, most likely.", cls: "dramatized", why: "Food from the king’s table (1:5, 1:8); the reason Scripture gives is that it would defile them — the offering detail is a common explanation, kept tentative (\"most likely\").", distance: "close", pan: -0.15 },
        { id: "3.2", kind: "line", who: "daniel", text: "[quiet, decided] Then I will not eat it. I will not defile myself.", cls: "scripture-paraphrase", ref: "DAN 1:8", why: "Daniel purposed in his heart not to defile himself.", distance: "close" },
        { id: "3.3", kind: "narration", who: "narrator", text: "But Daniel purposed in his heart that he would not defile himself with the king’s delicacies, nor with the wine which he drank.", cls: "scripture-exact", ref: "DAN 1:8", gap: 0.5 },
        { id: "3.4", kind: "narration", who: "narrator", text: "Now God made Daniel find kindness and compassion in the sight of the prince of the eunuchs.", cls: "scripture-exact", ref: "DAN 1:9" },
        { id: "3.5", kind: "line", who: "ashpenaz", text: "[worried, low] I fear my lord the king, who has appointed your food and your drink. For why should he see your faces worse looking than the youths who are of your own age? Then you would endanger my head with the king.", cls: "scripture-exact", ref: "DAN 1:10", distance: "near" },
        { id: "3.6", kind: "line", who: "daniel", text: "[respectful, earnest] Test your servants, I beg you, ten days; and let them give us vegetables to eat and water to drink.", cls: "scripture-exact", ref: "DAN 1:12", why: "Spoken to the steward (1:11).", distance: "close" },
        { id: "3.7", kind: "line", who: "daniel", text: "Then let our faces be examined before you, and the face of the youths who eat of the king’s delicacies; and as you see, deal with your servants.", cls: "scripture-exact", ref: "DAN 1:13", distance: "close" },
        { id: "3.8", kind: "line", who: "steward", text: "[a pause, then] Ten days.", cls: "dramatized", why: "He listened to them and tested them ten days (1:14).", distance: "near", gap: 0.8 },
        { id: "3.9", kind: "narration", who: "narrator", text: "So he listened to them in this matter, and tested them for ten days.", cls: "scripture-exact", ref: "DAN 1:14", gap: 2.0 },
        { id: "3.10", kind: "line", who: "steward", text: "[surprised] Look at you… healthier than any of them.", cls: "scripture-paraphrase", ref: "DAN 1:15", why: "At the end of ten days their faces appeared fairer (1:15).", distance: "near" },
        { id: "3.11", kind: "line", who: "hananiah", text: "[a quiet laugh] Vegetables and water.", cls: "dramatized", why: "Reaction; no claim.", distance: "close", pan: 0.15 },
        { id: "3.12", kind: "narration", who: "narrator", text: "So the steward took away their delicacies and the wine that they were given to drink, and gave them vegetables.", cls: "scripture-exact", ref: "DAN 1:16", gap: 1.5 },
      ],
    },
    {
      id: "s4", title: "Before the king", ref: "DAN 1:17-21", purpose: "God’s gift of wisdom; the four stand before Nebuchadnezzar.", preset: "palace-hall",
      beds: [
        { id: "b4-palace", layer: "environment", sound: "dan-palace", gain: -18, lead: 1, fadeIn: 1.5, fadeOut: 3, duck: true, loop: true },
        { id: "b4-mus", layer: "music", sound: "mus-dan-babylon", gain: -17, from: "4.3", fadeIn: 2, fadeOut: 4, tail: 3, duck: true, skip: 10 },
      ],
      beats: [
        { id: "4.1", kind: "narration", who: "narrator", text: "Now as for these four youths, God gave them knowledge and skill in all learning and wisdom; and Daniel had understanding in all visions and dreams.", cls: "scripture-exact", ref: "DAN 1:17", gap: 1.0 },
        { id: "4.2", kind: "sfx", sound: "dan-gong", cls: "action-interpreted", why: "Brought in before Nebuchadnezzar (1:18); the gong is staging.", distance: "mid" },
        { id: "4.3", kind: "line", who: "king", text: "[commanding, curious] So. These are the young men of Judah. Speak.", cls: "dramatized", why: "The king talked with them (1:19).", distance: "mid" },
        { id: "4.4", kind: "narration", who: "narrator", text: "The king talked with them; and among them all was found no one like Daniel, Hananiah, Mishael, and Azariah. Therefore they stood before the king.", cls: "scripture-exact", ref: "DAN 1:19", gap: 0.6 },
        { id: "4.5", kind: "line", who: "king", text: "[impressed, almost disbelieving] Ten times wiser than all my magicians and enchanters.", cls: "scripture-paraphrase", ref: "DAN 1:20", why: "He found them ten times better than all the magicians and enchanters (1:20).", distance: "mid", gap: 1.0 },
        { id: "4.6", kind: "narration", who: "narrator", text: "[warm, concluding] Daniel continued even to the first year of King Cyrus.", cls: "scripture-exact", ref: "DAN 1:21", gap: 3.0 },
      ],
    },
  ],
};
