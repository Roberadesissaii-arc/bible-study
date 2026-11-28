// The Big Picture — 2 Chronicles, "If My People" (v1, 28 Nov 2026; owner: "create for all of the books"). Glory fills
// the temple → A promise → A battle won by singing → A wicked king humbled → Jerusalem burns → "let him go up".
// Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are
// "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { JOSHUA_TRAILER } from "./joshua-trailer";
import { KINGS1_TRAILER } from "./kings1-trailer";
import { KINGS2_TRAILER } from "./kings2-trailer";
import { G, KIT_LOCAL, L, S, V, closing, env, hush, motif, mus, opening, sc } from "./trailer-kit";

const REUSED = new Set(["jos-battle", "1ki-fire", "2ki-burning"]);
const CHRONICLES2_SOUNDS = [
  motif("mus-2ch-motif", 60, "2 Chronicles", "0–15 s: radiant and holy, trumpets and a choir as one sound, a shimmering swell (glory fills the temple). 15–30 s: tense then triumphant, war drums answered by a choir singing (a battle won by praise). 30–45 s: dark and grieving, slow low strings and a distant horn (a city burned, seventy years of desolation). 45–60 s: a warm sunrise, the opening melody returning gently on ney and strings (Cyrus: let him go up)."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const CHRONICLES2_TRAILER: Episode = {
  id: "2CH-0", kind: "trailer", version: 1, title: "If My People", translation: "WEB", refs: ["2CH 1-36"], genre: "historical-narrative", status: "published",
  synopsis: "Glory fills Solomon’s temple and God makes a promise. Kings rise and fall — a battle won by singing, a wicked king humbled — until Jerusalem burns, and a decree says: go up.",
  setting: "Jerusalem and its temple, from Solomon to the exile and the return.",
  disclaimer: "If My People is a dramatized introduction to the book of 2 Chronicles, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", king: "jehoshaphat@trailer", prophet: "support:jahaziel", singers: "support:levites", cyrus: "cyrus@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...[JOSHUA_TRAILER, KINGS1_TRAILER, KINGS2_TRAILER].flatMap((e) => e.sounds.filter((s) => REUSED.has(s.id))), ...CHRONICLES2_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("2 Chronicles", "Glory", "2CH 5-7", "A cloud and fire in Solomon’s temple.", "palace-hall", [mus("b1-motif", "mus-2ch-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      S("1.3", "job-presence", "The trumpeters and singers were as one; the house was filled with a cloud (5:13).", { distance: "mid", gain: -6, seconds: 5.0, gap: 0 }),
      exact("1.4", "2CH 5:14", "[awed, hushed] for the LORD’s glory filled God’s house.", { at: "1.3.start", offset: 2.0, gap: 0.6 }),
      S("1.5", "1ki-fire", "Fire came down from heaven and consumed the burnt offering (7:1).", { distance: "near", gain: -4, seconds: 4.0, gap: 0.6 }),
    ]),
    sc("s2", "A promise", "2CH 7", "God answers Solomon by night.", "heavenly", [mus("b2-mus", "mus-job-court", -18)], [
      G("2.1", "2CH 7:14", "[grave, tender] if my people who are called by my name will humble themselves, pray, seek my face, and turn from their wicked ways, then I will hear from heaven, will forgive their sin, and will heal their land.", { gap: 1.2 }),
    ]),
    sc("s3", "A battle of praise", "2CH 20", "A vast army, a king who doesn’t know what to do, and singers at the front.", "open-plain-night", [mus("b3-motif", "mus-2ch-motif", -15, { skip: 15, fadeIn: 1.5, to: "3.4" })], [
      L("3.1", "king", "2CH 20:12", "[desperate, praying] We don’t know what to do, but our eyes are on you.", { distance: "close", gap: 0.5 }),
      L("3.2", "prophet", "2CH 20:15", "[bold, ringing] for the battle is not yours, but God’s.", { gap: 0.4 }),
      L("3.3", "singers", "2CH 20:21", "[singing, bold] Give thanks to the LORD, for his loving kindness endures forever.", { distance: "mid", gap: 0 }),
      S("3.4", "jos-battle", "When they began to sing and to praise, the LORD set ambushers (20:22).", { at: "3.3.end", offset: -1.0, distance: "far", gain: -6, seconds: 4.0, gap: 1.0 }),
    ]),
    sc("s4", "A king humbled", "2CH 33", "Even Manasseh, in chains, prays.", "small-house", [env("b4-room", "loc-kt-room", -26)], [
      V("4.1", "[low] The most wicked king of all… in chains, far from home.", "Reflects 2 Chronicles 33:1–11.", { gap: 0.4 }),
      exact("4.2", "2CH 33:12", "[quiet, moved] When he was in distress, he begged the LORD his God, and humbled himself greatly before the God of his fathers.", { gap: 0.4 }),
      exact("4.3", "2CH 33:13", "[warm] Then Manasseh knew that the LORD was God.", { gap: 1.2 }),
    ]),
    sc("s5", "Ruin", "2CH 36", "Jerusalem burns, and the land keeps its Sabbaths.", "city-street-stone", [env("b5-burn", "2ki-burning", -20, { to: "5.2" }), mus("b5-motif", "mus-2ch-motif", -15, { skip: 30, from: "5.2", fadeIn: 2, to: "5.3" })], [
      exact("5.1", "2CH 36:19", "[grave, slow] They burned God’s house, broke down the wall of Jerusalem,", { gap: 0.6 }),
      hush("5.2", 0.8, "Silence after the fire (sound design)."),
      V("5.3", "[low] Seventy years… of silence.", "Reflects 2 Chronicles 36:21.", { gap: 1.0 }),
    ]),
    sc("s6", "Go up", "2CH 36", "A Persian king’s decree.", "palace-hall", [mus("b6-motif", "mus-2ch-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      L("6.1", "cyrus", "2CH 36:23", "[regal, proclaiming] Whoever there is among you of all his people, the LORD his God be with him, and let him go up.", { gap: 1.6 }),
    ]),
    closing("s7", "2 Chronicles", "2CH 1-36", "If My People", "When God’s people humble themselves and pray, he hears from heaven.", "The book’s closing statement, reflecting 2 Chronicles 7:14."),
  ],
};
