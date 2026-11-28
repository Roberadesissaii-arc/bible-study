// The Big Picture — Joshua, "Strong and Courageous" (v1, 28 Nov 2026; owner: "create for all of the books"). The
// collection standard around six sequences: A new leader → A woman of Jericho → The river → The walls → The long day
// → A promise kept. Joshua and Rahab use their Bible Cinema voices from the Joshua 2 production. Every Scripture line
// is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the
// passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const JOSHUA_SOUNDS = [
  motif("mus-jos-motif", 60, "Joshua", "0–15 s: a sombre, expectant melody, a lone horn over low strings (Moses is dead; a river in flood). 15–30 s: the melody tense and stealthy, plucked oud and soft drum (spies in Jericho). 30–45 s: a rising march, frame drums and horns building in rounds (the walls, the battles). 45–60 s: the melody broad, warm and settled, strings and horns resolving (rest in the land, a promise kept)."),
  fx("jos-river", "A great river in flood rushing past, then the roar of water slowing and falling away to near silence as the current stops, a vast crowd gasping. No clear words, no music."),
  fx("jos-horns", "Seven ram's horn trumpets blowing as a great army marches in silence around a walled city, thousands of feet on dust. No voices, no music."),
  fx("jos-walls", "A huge shout from a vast army and blasting trumpets, then massive city walls cracking and collapsing in a thunderous roar of falling stone and dust. No clear words, no music."),
  fx("jos-battle", "A battle on a hillside under a blazing sky: clashing swords and shields, chariots, great hailstones crashing down from the sky. No clear words, no music."),
];

export const JOSHUA_TRAILER: Episode = {
  id: "JOS-0", kind: "trailer", version: 1, title: "Strong and Courageous", translation: "WEB", refs: ["JOS 1-24"], genre: "historical-narrative", status: "published",
  synopsis: "Moses is dead and a river stands in flood. A new leader, a woman in Jericho, walls that fall at a shout — and a promise of land kept to the last word.",
  setting: "The Jordan, Jericho, Gibeon and the land of Canaan.",
  disclaimer: "Strong and Courageous is a dramatized introduction to the book of Joshua, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", joshua: "joshua@conquest", rahab: "rahab@cinema", commander: "support:heavenly" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...JOSHUA_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Joshua", "A new leader", "JOS 1", "Moses is dead; the river is in flood; a command to be strong.", "open-plain-night", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3" }), mus("b1-motif", "mus-jos-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      G("1.3", "JOS 1:2", "[grave, majestic] Moses my servant is dead. Now therefore arise, go across this Jordan,", { gap: 0.6 }),
      V("1.4", "[low] A river in flood. A land of giants. And a man who had never led alone.", "Reflects Joshua 1:1–2 and 3:15.", { gap: 0.5 }),
      G("1.5", "JOS 1:9", "[strong, warm] Be strong and courageous. Don’t be afraid. Don’t be dismayed, for the LORD your God is with you wherever you go.", { gap: 1.2 }),
    ]),
    sc("s2", "A woman of Jericho", "JOS 2", "Two spies hidden on a roof, and a confession of faith.", "rooftop-night", [env("b2-insects", "loc-kt-insects", -26), mus("b2-mus", "mus-jos-motif", -17, { skip: 15, to: "2.2" })], [
      V("2.1", "[low, hushed] In the city that stood in their way… a woman hid two spies on her roof.", "Reflects Joshua 2:1–6.", { gap: 0.4 }),
      L("2.2", "rahab", "JOS 2:11", "[urgent, low] for the LORD your God, he is God in heaven above, and on earth beneath.", { distance: "close", gap: 1.0 }),
    ]),
    sc("s3", "The river", "JOS 3", "The Jordan stops.", "open-plain-night", [env("b3-wind", "loc-kt-wind", -26)], [
      S("3.1", "jos-river", "The waters which came down from above stood, and rose up in one heap (3:16).", { distance: "near", gain: -3, seconds: 6.0, gap: 0 }),
      V("3.2", "[rising, awed] And the river… stood still.", "Reflects Joshua 3:15–17.", { at: "3.1.start", offset: 3.6, gap: 1.0 }),
    ]),
    sc("s4", "The walls", "JOS 5-6", "A sword drawn, seven days of trumpets, and a shout.", "wall-exterior", [mus("b4-motif", "mus-jos-motif", -14, { skip: 30, fadeIn: 1.5, to: "4.6" })], [
      L("4.1", "joshua", "JOS 5:13", "[guarded] Are you for us, or for our enemies?", { gap: 0.4 }),
      L("4.2", "commander", "JOS 5:14", "[calm, grave] No; but I have come now as commander of the LORD’s army.", { distance: "mid", gap: 0.6 }),
      S("4.3", "jos-horns", "The priests blew the trumpets as they went around the city seven days (6:13–15).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      L("4.4", "joshua", "JOS 6:16", "[commanding, loud] Shout, for the LORD has given you the city!", { at: "4.3.start", offset: 3.4, gap: 0 }),
      S("4.5", "jos-walls", "The people shouted with a great shout, and the wall fell down flat (6:20).", { distance: "near", gain: -2, seconds: 5.0, gap: 0.6 }),
      V("4.6", "[low] And the walls… came down.", "Reflects Joshua 6:20.", { at: "4.5.start", offset: 2.8, gap: 1.0 }),
    ]),
    sc("s5", "The long day", "JOS 10", "A prayer in battle, and the sun stands still.", "mountain", [env("b5-wind", "loc-kt-wind", -24)], [
      S("5.1", "jos-battle", "The LORD cast down great stones from the sky on them (10:11).", { distance: "mid", gain: -4, seconds: 5.0, gap: 0 }),
      L("5.2", "joshua", "JOS 10:12", "[crying out, commanding] Sun, stand still on Gibeon! You, moon, stop in the valley of Aijalon!", { at: "5.1.start", offset: 2.0, gap: 1.2 }),
    ]),
    sc("s6", "A promise kept", "JOS 21-24", "Rest in the land, and a choice for every house.", "palace-hall", [mus("b6-motif", "mus-jos-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      V("6.1", "[warm] Every promise God had made… came to pass.", "Reflects Joshua 21:43–45.", { gap: 0.6 }),
      L("6.2", "joshua", "JOS 24:15", "[old, firm, warm] but as for me and my house, we will serve the LORD.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s7", "Joshua", "JOS 1-24", "Strong and Courageous", "Not one of God’s promises failed. All came to pass.", "The book’s closing statement, reflecting Joshua 21:45 and 23:14."),
  ],
};
