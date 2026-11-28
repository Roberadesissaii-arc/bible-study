// The Big Picture — 2 Samuel, "The Shepherd King" (v1, 28 Nov 2026; owner: "create for all of the books"). Lament →
// Joy → Covenant → Fall → Sorrow → Song. The promise of 7:16 is spoken by the LORD's voice, as the word Nathan brings
// (7:4–16). Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines
// are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const SAMUEL2_SOUNDS = [
  motif("mus-2sa-motif", 60, "2 Samuel", "0–15 s: a mournful lament on ney and low strings (the mighty fallen). 15–30 s: the same melody exultant, festive frame drums and lyres (a king dancing, a throne promised forever). 30–45 s: shadowed and guilty, the melody in a low minor (sin on a palace roof; a son’s rebellion). 45–60 s: a broken father’s grief resolving into a steady, grateful song (the LORD my rock)."),
  fx("2sa-dance", "A joyful procession into a city: ram's horn trumpets, frame drums and cymbals, a huge crowd shouting for joy, a man dancing with leaping footsteps. No clear words, no music melody."),
  fx("2sa-olives", "Barefoot footsteps on a stony hill road and a large crowd weeping as they climb slowly, wind in olive trees. No clear words, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const SAMUEL2_TRAILER: Episode = {
  id: "2SA-0", kind: "trailer", version: 1, title: "The Shepherd King", translation: "WEB", refs: ["2SA 1-24"], genre: "historical-narrative", status: "published",
  synopsis: "A shepherd becomes king, dances before the LORD, and is promised a throne forever — then falls on a palace roof, and weeps for a rebel son.",
  setting: "Hebron, Jerusalem and the Mount of Olives.",
  disclaimer: "The Shepherd King is a dramatized introduction to the book of 2 Samuel, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", david: "david@king", nathan: "nathan@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SAMUEL2_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("2 Samuel", "Lament", "2SA 1-5", "A king falls; a shepherd is crowned.", "open-plain-night", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3" }), mus("b1-motif", "mus-2sa-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      L("1.3", "david", "2SA 1:19", "[grieving] How the mighty have fallen!", { distance: "close", gap: 0.6 }),
      V("1.4", "[low, building] A shepherd. A fugitive. And now… a king.", "Reflects 2 Samuel 2:4 and 5:3.", { gap: 1.2 }),
    ]),
    sc("s2", "Joy", "2SA 6", "The ark comes to Jerusalem.", "open-plain-night", [mus("b2-motif", "mus-2sa-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      S("2.1", "2sa-dance", "David and all Israel brought up the ark with shouting and the sound of the trumpet (6:15).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      exact("2.2", "2SA 6:14", "[warm, joyful] David danced before the LORD with all his might;", { at: "2.1.start", offset: 2.0, gap: 1.0 }),
    ]),
    sc("s3", "Covenant", "2SA 7", "A house and a throne forever.", "palace-hall", [mus("b3-mus", "mus-job-court", -17)], [
      G("3.1", "2SA 7:16", "[majestic, tender] Your house and your kingdom will be made sure forever before you. Your throne will be established forever.", { gap: 1.2 }),
    ]),
    sc("s4", "Fall", "2SA 11-12", "An evening on a palace roof, and a prophet’s word.", "rooftop-night", [env("b4-insects", "loc-kt-insects", -26), mus("b4-motif", "mus-2sa-motif", -16, { skip: 30, fadeIn: 2, to: "4.3" })], [
      V("4.1", "[low, hushed] Then one evening… from the roof of his palace…", "Reflects 2 Samuel 11:2–4.", { gap: 0.8 }),
      L("4.2", "nathan", "2SA 12:7", "[piercing] You are the man!", { space: "palace-hall", gap: 0.8 }),
      L("4.3", "david", "2SA 12:13", "[broken, quiet] I have sinned against the LORD.", { distance: "close", space: "palace-hall", gap: 1.2 }),
    ]),
    sc("s5", "Sorrow", "2SA 15-18", "A son’s rebellion and a father’s grief.", "mountain", [env("b5-wind", "loc-kt-wind", -24)], [
      V("5.1", "[grave] A son’s rebellion. A father’s flight.", "Reflects 2 Samuel 15:1–14.", { gap: 0 }),
      S("5.2", "2sa-olives", "David went up the Mount of Olives, weeping, barefoot (15:30).", { distance: "mid", gain: -5, seconds: 4.5, gap: 0.4 }),
      L("5.3", "david", "2SA 18:33", "[anguished] My son Absalom! My son, my son Absalom! I wish I had died instead of you, Absalom, my son, my son!", { distance: "close", space: "small-house", gap: 1.4 }),
    ]),
    sc("s6", "Song", "2SA 22-23", "The king’s song of deliverance.", "palace-hall", [mus("b6-motif", "mus-2sa-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      L("6.1", "david", "2SA 22:2", "[steady, grateful] The LORD is my rock, my fortress, and my deliverer,", { distance: "close", gap: 1.6 }),
    ]),
    closing("s7", "2 Samuel", "2SA 1-24", "The Shepherd King", "A king falls. A father weeps. But God’s promise to David stands forever.", "The book’s closing statement, reflecting 2 Samuel 7:16 and 23:5."),
  ],
};
