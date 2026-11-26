// Bible Cinema — Daniel 5, "The Writing on the Wall". Script v1 (27 Nov 2026), part of the owner-approved Daniel production.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";

export const DAN_5: Episode = {
  id: "DAN-5", version: 1, title: "The Writing on the Wall", translation: "WEB", refs: ["DAN 5:1-31"], genre: "historical-narrative", status: "published",
  synopsis: "At Belshazzar’s feast the temple vessels are profaned — and a hand writes on the wall. The old prophet Daniel is called to read it: weighed in the balances, and found wanting. That night the king is slain.",
  setting: "The palace of Babylon on the night the city fell to the Medes and Persians.",
  disclaimer: "The Writing on the Wall is a dramatized adaptation inspired by Daniel chapter 5. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", king: "belshazzar", queen: "support:queen", daniel: "daniel@old", chaldean: "support:chaldean" },
  sounds: DANIEL_SOUNDS,
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    {
      id: "s1", title: "The feast", ref: "DAN 5:1-6", purpose: "Arrogance, the sacred vessels, the hand.", preset: "palace-hall",
      beds: [{ id: "b1-feast", layer: "environment", sound: "dan-feast", gain: -14, lead: 2, to: "1.4", fadeIn: 2, fadeOut: 0.3, duck: true, loop: true }],
      beats: [
        { id: "1.0", kind: "narration", who: "narrator", text: "[quietly] The Writing on the Wall. A dramatized adaptation, inspired by Daniel chapter five.", cls: "dramatized", why: "Required disclaimer.", gap: 1.5 },
        { id: "1.1", kind: "narration", who: "narrator", text: "Belshazzar the king made a great feast to a thousand of his lords, and drank wine before the thousand.", cls: "scripture-exact", ref: "DAN 5:1" },
        { id: "1.2", kind: "line", who: "king", text: "[drunk, loud] Bring the vessels my father took from the temple in Jerusalem! We will drink from the gods of Judah’s cups!", cls: "scripture-paraphrase", ref: "DAN 5:2", why: "He commanded the gold and silver vessels from the temple be brought, to drink from them (5:2). \"Gods of Judah’s cups\" is his mockery, not a claim.", distance: "mid", delivery: { intensity: 0.85, shout: true } },
        { id: "1.3", kind: "narration", who: "narrator", text: "They drank wine, and praised the gods of gold, and of silver, of bronze, of iron, of wood, and of stone.", cls: "scripture-exact", ref: "DAN 5:4", gap: 0.6 },
        { id: "1.4", kind: "sfx", sound: "dan-crowd-gasp", cls: "action-interpreted", why: "The hand appears (5:5); the hall’s reaction is staging.", distance: "mid" },
        { id: "1.5", kind: "sfx", sound: "dan-hand-writes", cls: "action-stated", ref: "DAN 5:5", why: "The fingers wrote on the plaster (5:5); the sound is staging.", distance: "mid" },
        { id: "1.6", kind: "narration", who: "narrator", text: "[hushed] In the same hour, the fingers of a man’s hand came out and wrote near the lamp stand on the plaster of the wall of the king’s palace. The king saw the part of the hand that wrote.", cls: "scripture-exact", ref: "DAN 5:5", at: "1.5.start", offset: 1.2 },
        { id: "1.7", kind: "narration", who: "narrator", text: "Then the king’s face was changed in him… and his knees struck one against another.", cls: "scripture-paraphrase", ref: "DAN 5:6", why: "5:6 shortened; the words kept are Scripture’s.", gap: 1.2 },
      ],
    },
    {
      id: "s2", title: "The queen remembers", ref: "DAN 5:7-16", purpose: "Wise men fail; the queen remembers Daniel.", preset: "palace-hall",
      beds: [
        { id: "b2-hall", layer: "environment", sound: "dan-palace", gain: -18, fadeIn: 1, fadeOut: 2, duck: true, loop: true },
        { id: "b2-tension", layer: "music", sound: "mus-dan-tension", gain: -17, fadeIn: 2, fadeOut: 3, duck: true },
      ],
      beats: [
        { id: "2.1", kind: "line", who: "king", text: "[terrified, shouting] Whoever reads this writing and shows me its interpretation shall be clothed with purple, and have a chain of gold about his neck, and shall be the third ruler in the kingdom.", cls: "scripture-exact", ref: "DAN 5:7", distance: "mid", delivery: { intensity: 0.9 } },
        { id: "2.2", kind: "line", who: "chaldean", text: "[ashamed, low] We cannot read it, O king.", cls: "scripture-paraphrase", ref: "DAN 5:8", why: "They could not read the writing (5:8).", distance: "near", gap: 0.8 },
        { id: "2.3", kind: "line", who: "queen", text: "[composed, commanding] O king, live forever; don’t let your thoughts trouble you, nor let your face be changed.", cls: "scripture-exact", ref: "DAN 5:10", distance: "near" },
        { id: "2.4", kind: "line", who: "queen", text: "There is a man in your kingdom in whom is the spirit of the holy gods… Now let Daniel be called, and he will show the interpretation.", cls: "scripture-paraphrase", ref: "DAN 5:11-12", why: "The queen’s words of 5:11–12, shortened.", distance: "near", gap: 1.0 },
        { id: "2.5", kind: "line", who: "king", text: "[uneasy] Are you that Daniel of the children of the captivity of Judah, whom the king my father brought out of Judah?", cls: "scripture-exact", ref: "DAN 5:13", distance: "near" },
        { id: "2.6", kind: "line", who: "king", text: "If you can read the writing and make known to me its interpretation, you shall be clothed with purple, and have a chain of gold around your neck, and shall be the third ruler in the kingdom.", cls: "scripture-exact", ref: "DAN 5:16", distance: "near", gap: 1.0 },
      ],
    },
    {
      id: "s3", title: "Weighed in the balances", ref: "DAN 5:17-31", purpose: "Daniel’s fearless word, and the fall of Babylon.", preset: "palace-hall",
      beds: [
        { id: "b3-hall", layer: "environment", sound: "dan-palace", gain: -20, fadeIn: 1, to: "3.6", fadeOut: 2, duck: true, loop: true },
        { id: "b3-wonder", layer: "music", sound: "mus-dan-wonder", gain: -17, from: "3.4", fadeIn: 3, fadeOut: 4, tail: 3, duck: true },
      ],
      beats: [
        { id: "3.1", kind: "line", who: "daniel", text: "[old, unafraid] Let your gifts be to yourself, and give your rewards to another. Nevertheless, I will read the writing to the king, and make known to him the interpretation.", cls: "scripture-exact", ref: "DAN 5:17", distance: "near" },
        { id: "3.2", kind: "line", who: "daniel", text: "[grave] You, his son, Belshazzar, have not humbled your heart, though you knew all this, but have lifted up yourself against the Lord of heaven…", cls: "scripture-exact", ref: "DAN 5:22-23", distance: "near" },
        { id: "3.3", kind: "line", who: "daniel", text: "[slow] and you have not glorified the God in whose hand your breath is, and whose are all your ways.", cls: "scripture-exact", ref: "DAN 5:23", distance: "near", gap: 1.5 },
        { id: "3.4", kind: "line", who: "daniel", text: "[reading, measured] Mene, mene, tekel, upharsin.", cls: "scripture-exact", ref: "DAN 5:25", distance: "near", gap: 1.5 },
        { id: "3.5", kind: "line", who: "daniel", text: "Mene: God has counted your kingdom, and brought it to an end. Tekel: you are weighed in the balances, and are found wanting. Peres: your kingdom is divided, and given to the Medes and Persians.", cls: "scripture-exact", ref: "DAN 5:26-28", distance: "near", gap: 2.5 },
        { id: "3.6", kind: "narration", who: "narrator", text: "[low, final] In that night Belshazzar the Chaldean King was slain. Darius the Mede received the kingdom, being about sixty-two years old.", cls: "scripture-exact", ref: "DAN 5:30-31", gap: 3.0 },
      ],
    },
  ],
};
