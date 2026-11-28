// The Big Picture — Nehemiah, "Rise Up and Build" (v1, 28 Nov 2026; owner: "create for all of the books"). Bad news
// and a prayer → A king's question → Ruined gates → Building with a sword in one hand → Fifty-two days → The law read,
// and joy. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines
// are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, S, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const NEHEMIAH_SOUNDS = [
  motif("mus-neh-motif", 60, "Nehemiah", "0–15 s: grieving and prayerful, a solo ney over a low drone (news of a broken city). 15–30 s: determined and rising, a steady frame drum like a heartbeat (a request to a king; let's rise up and build). 30–45 s: driving and watchful, quick percussion with a tense brass call (building with a sword in one hand). 45–60 s: festive and radiant, lyres, cymbals and a joyful choir (the wall finished; the joy of the LORD)."),
  fx("neh-building", "Builders on a city wall: stones lifted and set, hammers and chisels, mortar scraped, swords clanking at their sides, then a sudden ram's horn blast of alarm. No clear words, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const NEHEMIAH_TRAILER: Episode = {
  id: "NEH-0", kind: "trailer", version: 1, title: "Rise Up and Build", translation: "WEB", refs: ["NEH 1-13"], genre: "historical-narrative", status: "published",
  synopsis: "A cupbearer weeps over a broken city, asks a king, and rallies a people to rebuild Jerusalem's wall — with a sword in one hand — in fifty-two days.",
  setting: "Susa and the ruined walls of Jerusalem.",
  disclaimer: "Rise Up and Build is a dramatized introduction to the book of Nehemiah, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", nehemiah: "nehemiah@trailer", king: "support:artaxerxes", people: "support:israel" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...NEHEMIAH_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Nehemiah", "A prayer", "NEH 1-2", "News from Jerusalem, and a king's question.", "palace-hall", [mus("b1-motif", "mus-neh-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      L("1.3", "nehemiah", "NEH 1:4", "[grieving, low] When I heard these words, I sat down and wept,", { distance: "close", gap: 0.6 }),
      L("1.4", "king", "NEH 2:4", "[regal, curious] What is your request?", { gap: 0.6 }),
      L("1.5", "nehemiah", "NEH 2:4", "[hushed] So I prayed to the God of heaven.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Ruined gates", "NEH 2", "A night ride, and a call to build.", "open-plain-night", [env("b2-wind", "loc-kt-wind", -24), mus("b2-motif", "mus-neh-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "nehemiah", "NEH 2:17", "[urgent, rallying] You see the bad situation that we are in, how Jerusalem lies waste, and its gates are burned with fire. Come, let’s build up the wall of Jerusalem,", { gap: 0.4 }),
      L("2.2", "people", "NEH 2:18", "[answering, eager] Let’s rise up and build.", { distance: "mid", gap: 1.2 }),
    ]),
    sc("s3", "A sword and a trowel", "NEH 4-6", "Building under threat.", "city-street-stone", [env("b3-build", "neh-building", -20, { to: "3.2" }), mus("b3-motif", "mus-neh-motif", -15, { skip: 30, fadeIn: 1.5, to: "3.4" })], [
      exact("3.1", "NEH 4:17", "[steady] everyone with one of his hands did the work, and with the other held his weapon.", { gap: 0.4 }),
      L("3.2", "nehemiah", "NEH 4:14", "[commanding] Don’t be afraid of them! Remember the Lord, who is great and awesome,", { gap: 0.4 }),
      L("3.3", "nehemiah", "NEH 6:3", "[firm, unshaken] I am doing a great work, so that I can’t come down.", { distance: "close", gap: 0.4 }),
      S("3.4", "trailer-boom", "The wall is finished (6:15).", { distance: "near", gain: -3, gap: 0.2 }),
      exact("3.5", "NEH 6:15", "[triumphant, slow] So the wall was finished in the twenty-fifth day of Elul, in fifty-two days.", { gap: 1.2 }),
    ]),
    sc("s4", "The law read", "NEH 8", "A people weep, then rejoice.", "city-street-stone", [mus("b4-motif", "mus-neh-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      exact("4.1", "NEH 8:8", "[warm, deliberate] They read in the book, in the law of God, distinctly; and they gave the sense, so that they understood the reading.", { gap: 0.4 }),
      L("4.2", "people", "NEH 8:6", "[reverent, together] Amen, Amen,", { distance: "mid", gap: 0.6 }),
      L("4.3", "nehemiah", "NEH 8:10", "[gentle, joyful] Don’t be grieved, for the joy of the LORD is your strength.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s5", "Nehemiah", "NEH 1-13", "Rise Up and Build", "What God’s people build with prayer, God brings to completion.", "The book’s closing statement, reflecting Nehemiah 2:20 and 6:15–16."),
  ],
};
