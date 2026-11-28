// The Big Picture — Ruth, "Under His Wings" (v1, 28 Nov 2026; owner: "create for all of the books"). A short, tender
// book, so a gentle trailer: Famine and loss → A vow → Bitterness → A field → A night → A redeemer (and a king’s family
// line). Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are
// "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KIT_LOCAL, L, S, V, bedSound, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const RUTH_SOUNDS = [
  motif("mus-rut-motif", 60, "Ruth", "0–15 s: a tender, grieving melody on a solo ney (famine, three widows). 15–30 s: the melody steadies with a quiet resolve, warm low strings (Ruth’s vow, the road to Bethlehem). 30–45 s: gentle and pastoral, a soft frame drum like footsteps in a harvest field (Boaz’s kindness). 45–60 s: warm and joyful, full strings blossoming, a quiet wonder (redemption, a child, the line of David)."),
  bedSound("rut-harvest", "A barley field at harvest in the hills of Bethlehem: sickles cutting grain, sheaves tied, reapers far off calling without clear words, larks, a warm breeze."),
  fx("rut-night", "A threshing floor on a hill at night: a soft wind over piled grain, a man sleeping and breathing slowly, a woman's careful footsteps, a cloak rustling. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const RUTH_TRAILER: Episode = {
  id: "RUT-0", kind: "trailer", version: 1, title: "Under His Wings", translation: "WEB", refs: ["RUT 1-4"], genre: "historical-narrative", status: "published",
  synopsis: "Famine, three funerals and a long road home. A foreign widow who will not leave, a field of barley, a night on the threshing floor — and a redeemer.",
  setting: "Moab and Bethlehem in the days of the judges.",
  disclaimer: "Under His Wings is a dramatized introduction to the book of Ruth, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", ruth: "ruth@trailer", naomi: "naomi@trailer", boaz: "boaz@trailer", women: "support:women-bethlehem" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...RUTH_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Ruth", "Famine and loss", "RUT 1", "Three widows and nowhere to go.", "open-plain-night", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3" }), mus("b1-motif", "mus-rut-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      exact("1.3", "RUT 1:1", "[intimate, deliberate] In the days when the judges judged, there was a famine in the land.", { gap: 0.5 }),
      V("1.4", "[low] Three funerals. Three widows. And nowhere left to go.", "Reflects Ruth 1:3–5.", { gap: 1.4 }),
    ]),
    sc("s2", "A vow", "RUT 1", "A foreign daughter-in-law who will not leave.", "open-plain-night", [env("b2-wind", "loc-kt-wind", -26), mus("b2-motif", "mus-rut-motif", -16, { skip: 15, to: "2.1" })], [
      L("2.1", "ruth", "RUT 1:16", "[tearful, resolute] for where you go, I will go; and where you stay, I will stay. Your people will be my people, and your God my God.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s3", "Bitterness", "RUT 1", "Home again, and empty.", "small-house", [env("b3-room", "loc-kt-room", -26)], [
      S("3.1", "loc-kt-steps", "The two women walked until they came to Bethlehem (1:19).", { distance: "mid", gain: -7, gap: 0 }),
      L("3.2", "naomi", "RUT 1:20-21", "[bitter, weary] Call me Mara, for the Almighty has dealt very bitterly with me. I went out full, and the LORD has brought me home again empty.", { at: "3.1.start", offset: 1.6, distance: "close", gap: 1.0 }),
    ]),
    sc("s4", "A field", "RUT 2", "Gleaning among the sheaves of a kind man.", "camp-morning", [env("b4-harvest", "rut-harvest", -22), mus("b4-motif", "mus-rut-motif", -15, { skip: 30, fadeIn: 2, to: "4.2" })], [
      L("4.1", "ruth", "RUT 2:10", "[humble, amazed] Why have I found favor in your sight, that you should take knowledge of me, since I am a foreigner?", { gap: 0.5 }),
      L("4.2", "boaz", "RUT 2:12", "[kind, warm] May the LORD repay your work, and a full reward be given to you from the LORD, the God of Israel, under whose wings you have come to take refuge.", { gap: 1.0 }),
    ]),
    sc("s5", "A night", "RUT 3", "A question on the threshing floor.", "open-plain-night", [env("b5-insects", "loc-kt-insects", -26)], [
      S("5.1", "rut-night", "She went down to the threshing floor and lay at his feet (3:6–8).", { distance: "near", gain: -6, seconds: 4.0, gap: 0 }),
      L("5.2", "ruth", "RUT 3:9", "[hushed] I am Ruth your servant. Therefore spread the corner of your garment over your servant; for you are a near kinsman.", { at: "5.1.start", offset: 2.0, distance: "close", gap: 0.6 }),
      L("5.3", "boaz", "RUT 3:11", "[gentle] Now, my daughter, don’t be afraid.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s6", "A redeemer", "RUT 4", "A child — and a family line leading to a king.", "camp-morning", [mus("b6-motif", "mus-rut-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      L("6.1", "women", "RUT 4:14", "[joyful] Blessed be the LORD, who has not left you today without a near kinsman.", { distance: "mid", gap: 0.8 }),
      V("6.2", "[warm, rising] And the child born that day…", "Reflects Ruth 4:13–17.", { gap: 0.3 }),
      exact("6.3", "RUT 4:17", "[slow, wondering] He is the father of Jesse, the father of David.", { gap: 1.6 }),
    ]),
    closing("s7", "Ruth", "RUT 1-4", "Under His Wings", "In the darkest seasons, God is quietly writing redemption.", "The book’s closing statement, reflecting Ruth 2:12 and 4:14–17."),
  ],
};
