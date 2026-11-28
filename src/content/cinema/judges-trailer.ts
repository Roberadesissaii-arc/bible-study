// The Big Picture — Judges, "When There Was No King" (v1, 28 Nov 2026; owner: "create for all of the books"). A dark
// book about a cycle of forgetting and rescue: A generation that forgot → Deborah → Gideon → Samson → The verdict. Every
// Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized"
// with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { JOSHUA_TRAILER } from "./joshua-trailer";
import { KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const JUDGES_SOUNDS = [
  motif("mus-jdg-motif", 60, "Judges", "0–15 s: a restless, circling melody that keeps falling back (a people forgetting God). 15–30 s: a call to battle, frame drums and horns (Deborah, Gideon). 30–45 s: heavy and tragic, the melody slowed and broken (Samson’s fall). 45–60 s: unresolved and sorrowful, ending on an open, questioning chord (no king; everyone right in his own eyes)."),
  fx("jdg-pitchers", "At night three hundred men suddenly smash clay pitchers, torches flare, ram's horn trumpets blast all around a sleeping camp, and an army wakes in panic. No clear words, no music."),
  fx("jdg-shears", "Hair cut with iron shears while a man sleeps, then bronze chains clanking shut around his wrists and a crowd jeering in the distance. No clear words, no music."),
  fx("jdg-temple", "Two great stone pillars groaning under strain, cracking, and a crowded temple collapsing with a thunderous roar and screams cut short. No clear words, no music."),
];

export const JUDGES_TRAILER: Episode = {
  id: "JDG-0", kind: "trailer", version: 1, title: "When There Was No King", translation: "WEB", refs: ["JDG 1-21"], genre: "historical-narrative", status: "published",
  synopsis: "A generation forgets God, and the same story repeats: oppression, a cry for help, a deliverer. Deborah, Gideon, Samson — and a people doing what is right in their own eyes.",
  setting: "Israel in the land of Canaan, between Joshua and the kings.",
  disclaimer: "When There Was No King is a dramatized introduction to the book of Judges, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", deborah: "deborah@trailer", angel: "support:heavenly", gideon: "gideon@trailer", men: "support:gideon-men", samson: "samson@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...JOSHUA_TRAILER.sounds.filter((s) => s.id.startsWith("jos-")), ...JUDGES_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Judges", "A generation that forgot", "JDG 2", "The same story, again and again.", "open-plain-night", [env("b1-wind", "loc-kt-wind", -24, { from: "1.3" }), mus("b1-motif", "mus-jdg-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      { id: "1.3", kind: "narration", who: "narrator", text: "[intimate, deliberate] another generation arose after them who didn’t know the LORD,", cls: "scripture-exact", ref: "JDG 2:10", gap: 0.6 },
      V("1.4", "[low] And the same story… again. And again.", "Reflects Judges 2:11–19: sin, oppression, a cry, a deliverer.", { gap: 1.4 }),
    ]),
    sc("s2", "Deborah", "JDG 4-5", "A prophetess sends an army into battle.", "open-plain-night", [mus("b2-motif", "mus-jdg-motif", -15, { skip: 15, to: "2.2" })], [
      L("2.1", "deborah", "JDG 4:14", "[commanding, certain] Go; for this is the day in which the LORD has delivered Sisera into your hand.", { gap: 0 }),
      S("2.2", "jos-battle", "The LORD routed Sisera and all his chariots (4:15).", { distance: "mid", gain: -5, seconds: 4.0, gap: 0.6 }),
    ]),
    sc("s3", "Gideon", "JDG 6-7", "The least of his family, three hundred men, and torches in the night.", "open-plain-night", [env("b3-insects", "loc-kt-insects", -26, { to: "3.3" })], [
      L("3.1", "angel", "JDG 6:12", "[luminous, calm] The LORD is with you, you mighty man of valor!", { distance: "mid", gap: 0.4 }),
      L("3.2", "gideon", "JDG 6:15", "[startled, small] O Lord, how shall I save Israel? Behold, my family is the poorest in Manasseh, and I am the least in my father’s house.", { distance: "close", gap: 0.8 }),
      S("3.3", "jdg-pitchers", "They blew the trumpets, broke the pitchers and held the torches (7:20).", { distance: "near", gain: -3, seconds: 4.5, gap: 0 }),
      L("3.4", "men", "JDG 7:20", "[shouting] The sword of the LORD and of Gideon!", { at: "3.3.start", offset: 1.8, distance: "mid", gap: 1.2 }),
    ]),
    sc("s4", "Samson", "JDG 16", "The strongest man alive, and his weakness.", "palace-hall", [env("b4-feast", "dan-feast", -24, { from: "4.4", to: "4.5" }), mus("b4-motif", "mus-jdg-motif", -15, { skip: 30, fadeIn: 2, to: "4.6" })], [
      V("4.1", "[low] The strongest man alive… had one weakness.", "Reflects Judges 16:4–17.", { gap: 0.3 }),
      L("4.2", "samson", "JDG 16:17", "[low, confessing] If I am shaved, then my strength will go from me", { distance: "close", gap: 0.3 }),
      S("4.3", "jdg-shears", "They shaved off the seven locks of his head and bound him with fetters of bronze (16:19–21).", { distance: "near", gain: -4, seconds: 4.5, gap: 0.2 }),
      V("4.4", "[grave] Blind. Bound. Mocked by his enemies.", "Reflects Judges 16:21–25.", { gap: 0.6 }),
      L("4.5", "samson", "JDG 16:28", "[desperate, praying] Lord GOD, remember me, please, and strengthen me, please, only this once,", { distance: "close", gap: 0.3 }),
      S("4.6", "jdg-temple", "The house fell on the lords and on all the people in it (16:30).", { distance: "near", gain: -2, seconds: 5.0, gap: 0 }),
      hush("4.7", 1.2, "Silence after the fall (sound design)."),
    ]),
    sc("s5", "No king", "JDG 17-21", "The book’s own verdict.", "dry", [env("b5-wind", "loc-kt-wind", -24), mus("b5-motif", "mus-jdg-motif", -14, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      { id: "5.1", kind: "narration", who: "narrator", text: "[low, sorrowful] In those days there was no king in Israel. Everyone did that which was right in his own eyes.", cls: "scripture-exact", ref: "JDG 21:25", gap: 1.6 },
    ]),
    closing("s6", "Judges", "JDG 1-21", "When There Was No King", "When everyone does what is right in their own eyes, God still raises up deliverers.", "The book’s closing statement, reflecting Judges 2:16–18 and 21:25."),
  ],
};
