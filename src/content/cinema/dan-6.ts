// Bible Cinema — Daniel 6, "The Lions’ Den". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_6: Episode = {
  id: "DAN-6", version: 1, title: "The Lions’ Den", translation: "WEB", refs: ["DAN 6:1-28"], genre: "historical-narrative", status: "published",
  synopsis: "Jealous officials trap the old prophet with a law no one may break. Daniel prays as he always has — toward Jerusalem, three times a day. King Darius cannot save him, and spends the night fasting. At dawn: “My God has sent his angel, and has shut the lions’ mouths.”",
  setting: "Babylon under Darius the Mede.",
  disclaimer: "The Lions’ Den is a dramatized adaptation inspired by Daniel chapter 6. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", king: "darius", daniel: "daniel@old", official: "support:chaldean", second: "support:counselor" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "The trap", ref: "DAN 6:1-9", purpose: "No fault in Daniel — except his faithfulness to his God.", preset: "palace-hall",
      beds: [
        { id: "b1-hall", layer: "environment", sound: "dan-palace", gain: -19, lead: 1.5, fadeIn: 1.5, fadeOut: 2, duck: true, loop: true },
        { id: "b1-tension", layer: "music", sound: "mus-dan-tension", gain: -18, from: "1.2", fadeIn: 3, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Lions’ Den. A dramatized adaptation, inspired by Daniel chapter six.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "narration", who: "narrator", text: "Then this Daniel was distinguished above the presidents and the local governors, because an excellent spirit was in him; and the king thought to set him over the whole realm.", cls: "scripture-exact", ref: "DAN 6:3" },
        { id: "1.2", kind: "line", who: "official", text: "[low, bitter] We won’t find any occasion against this Daniel, unless we find it against him concerning the law of his God.", cls: "scripture-exact", ref: "DAN 6:5", distance: "close", pan: -0.15 },
        { id: "1.3", kind: "line", who: "second", text: "[sly] Then let the law of his God be the trap.", cls: "dramatized", why: "Their plan (6:5–7); no claim.", distance: "close", pan: 0.15, gap: 1.0 },
        { id: "1.4", kind: "line", who: "official", text: "[flattering] King Darius, live forever! Whoever asks a petition of any god or man for thirty days, except of you, O king, he shall be cast into the den of lions.", cls: "scripture-paraphrase", ref: "DAN 6:6-7", why: "Their proposal (6:6–7), shortened; the words kept are Scripture’s.", distance: "near" },
        { id: "1.5", kind: "line", who: "official", text: "Now, O king, establish the decree and sign the writing, that it not be changed, according to the law of the Medes and Persians, which doesn’t alter.", cls: "scripture-exact", ref: "DAN 6:8", distance: "near" },
        { id: "1.6", kind: "sfx", sound: "dan-scroll", cls: "action-stated", ref: "DAN 6:9", why: "Darius signed the decree (6:9); the sound is staging.", distance: "near" },
        { id: "1.7", kind: "narration", who: "narrator", text: "Therefore King Darius signed the writing and the decree.", cls: "scripture-exact", ref: "DAN 6:9", gap: 1.5 },
      ],
    },
    {
      id: "s2", title: "Windows toward Jerusalem", ref: "DAN 6:10-17", purpose: "Daniel prays as before; the king cannot undo his own law.", preset: "small-house",
      beds: [
        { id: "b2-room", layer: "environment", sound: "loc-dan-room", gain: -28, lead: 1, to: "2.3", fadeIn: 1, fadeOut: 1, loop: true },
        { id: "b2-faith", layer: "music", sound: "mus-dan-faith", gain: -17, to: "2.3", fadeIn: 2, fadeOut: 2, duck: true },
        { id: "b2-hall", layer: "environment", sound: "dan-palace", gain: -20, from: "2.4", fadeIn: 1, fadeOut: 2, duck: true, loop: true },
      ],
      beats: [
        { id: "2.1", kind: "sfx", sound: "dan-window", cls: "action-stated", ref: "DAN 6:10", why: "His windows were open toward Jerusalem and he knelt (6:10); the sound is staging.", distance: "near" },
        { id: "2.2", kind: "narration", who: "narrator", text: "When Daniel knew that the writing was signed, he went into his house (now his windows were open in his room toward Jerusalem) and he kneeled on his knees three times a day, and prayed, and gave thanks before his God, as he did before.", cls: "scripture-exact", ref: "DAN 6:10" },
        { id: "2.3", kind: "line", who: "daniel", text: "[quiet prayer] I thank you… God of my fathers.", cls: "dramatized", why: "He prayed and gave thanks (6:10); the words of his prayer are not recorded — a brief echo of 2:23.", distance: "close", gap: 1.2 },
        { id: "2.4", kind: "line", who: "official", text: "[triumphant] That Daniel, who is of the children of the captivity of Judah, doesn’t respect you, O king, nor the decree that you have signed, but makes his petition three times a day.", cls: "scripture-exact", ref: "DAN 6:13", distance: "near" },
        { id: "2.5", kind: "narration", who: "narrator", text: "Then the king, when he heard these words, was very displeased, and set his heart on Daniel to deliver him; and he labored until the going down of the sun to rescue him.", cls: "scripture-exact", ref: "DAN 6:14" },
        { id: "2.6", kind: "line", who: "second", text: "[cold] Know, O king, that it is a law of the Medes and Persians, that no decree nor statute which the king establishes may be changed.", cls: "scripture-exact", ref: "DAN 6:15", distance: "near", gap: 1.0 },
        { id: "2.7", kind: "line", who: "king", text: "[anguished, low] Your God whom you serve continually, he will deliver you.", cls: "scripture-exact", ref: "DAN 6:16", distance: "close" },
        { id: "2.8", kind: "sfx", sound: "dan-stone-seal", cls: "action-stated", ref: "DAN 6:17", why: "A stone was laid on the den and sealed (6:17); the sound is staging.", distance: "near", gap: 1.0 },
      ],
    },
    {
      id: "s3", title: "The longest night", ref: "DAN 6:18-23", purpose: "A sleepless king; a dawn cry; the answer from the den.", preset: "mountain",
      beds: [
        { id: "b3-night", layer: "environment", sound: "dan-night-palace", gain: -20, lead: 1, to: "3.1", fadeIn: 1, fadeOut: 2, loop: true },
        { id: "b3-den", layer: "environment", sound: "dan-den", gain: -18, from: "3.2", fadeIn: 2, fadeOut: 3, duck: true, loop: true },
        { id: "b3-wonder", layer: "music", sound: "mus-dan-wonder", gain: -17, from: "3.4", fadeIn: 3, fadeOut: 4, duck: true },
      ],
      beats: [
        { id: "3.1", kind: "narration", who: "narrator", text: "Then the king went to his palace, and passed the night fasting. No musical instruments were brought before him; and his sleep fled from him.", cls: "scripture-exact", ref: "DAN 6:18", gap: 2.0 },
        { id: "3.2", kind: "sfx", sound: "dan-lions-roar", cls: "action-interpreted", why: "The den of lions (6:16–22); their sound is staging.", distance: "mid" },
        { id: "3.3", kind: "line", who: "king", text: "[troubled, calling down] Daniel, servant of the living God, is your God, whom you serve continually, able to deliver you from the lions?", cls: "scripture-exact", ref: "DAN 6:20", distance: "mid", delivery: { intensity: 0.8 }, gap: 2.0 },
        { id: "3.4", kind: "line", who: "daniel", text: "[from below, calm] O king, live forever! My God has sent his angel, and has shut the lions’ mouths, and they have not hurt me, because innocence was found in me before him; and also before you, O king, I have done no harm.", cls: "scripture-paraphrase", ref: "DAN 6:21-22", why: "Daniel’s answer, 6:21–22 joined; the words are Scripture’s.", distance: "far" },
        { id: "3.5", kind: "narration", who: "narrator", text: "So Daniel was taken up out of the den, and no kind of harm was found on him, because he had trusted in his God.", cls: "scripture-exact", ref: "DAN 6:23", gap: 2.0 },
      ],
    },
    {
      id: "s4", title: "The living God", ref: "DAN 6:24-28", purpose: "Justice, and the king’s decree to all the earth.", preset: "palace-hall",
      beds: [
        { id: "b4-hall", layer: "environment", sound: "dan-palace", gain: -20, fadeIn: 1.5, fadeOut: 3, duck: true, loop: true },
        { id: "b4-faith", layer: "music", sound: "mus-dan-faith", gain: -16, fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "4.1", kind: "narration", who: "narrator", text: "[grave] The king commanded, and they brought those men who had accused Daniel, and they cast them into the den of lions.", cls: "scripture-paraphrase", ref: "DAN 6:24", why: "6:24, shortened.", gap: 1.0 },
        { id: "4.2", kind: "line", who: "king", text: "[proclaiming, deep] I make a decree that in all the dominion of my kingdom men tremble and fear before the God of Daniel. For he is the living God, and steadfast forever. His kingdom is that which will not be destroyed.", cls: "scripture-exact", ref: "DAN 6:26", distance: "near" },
        { id: "4.3", kind: "line", who: "king", text: "He delivers and rescues. He works signs and wonders in heaven and in earth, who has delivered Daniel from the power of the lions.", cls: "scripture-exact", ref: "DAN 6:27", distance: "near" },
        { id: "4.4", kind: "narration", who: "narrator", text: "[warm, concluding] So this Daniel prospered in the reign of Darius and in the reign of Cyrus the Persian.", cls: "scripture-exact", ref: "DAN 6:28", gap: 3.0 },
      ],
    },
  ],
};
