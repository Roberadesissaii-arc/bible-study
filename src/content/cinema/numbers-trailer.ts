// The Big Picture — Numbers, "The Long Way Home" (v1, 28 Nov 2026; owner: "create for all of the books"). The
// collection standard around five sequences: The road → Fear → The wilderness → A prophet for hire → Blessing. Every
// Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized"
// with the passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { GENESIS_TRAILER } from "./genesis-trailer";
import { EXODUS_TRAILER } from "./exodus-trailer";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const NUMBERS_SOUNDS = [
  motif("mus-num-motif", 60, "Numbers", "0–15 s: a hopeful walking melody, a steady frame drum, a people on the move (the road). 15–30 s: the melody unsettled and shrinking, low strings and doubt (fear, rebellion). 30–45 s: dry and weary, sparse ney over wind-like strings (forty years in the wilderness). 45–60 s: the melody returns warm and broad, horns and strings, tender and hopeful (God’s faithfulness, blessing)."),
  bedSound("num-camp", "A vast wilderness camp of tents in the desert: tent cloth flapping in a dry wind, sheep and goats, distant voices without clear words, the crackle of a cooking fire."),
  fx("num-murmur", "A great crowd at night grumbling, then weeping and crying out together in despair, voices rising and falling. No clear words, no music."),
  fx("num-rock", "A wooden rod striking a rock twice, hard, then a rush of water gushing out and splashing over stones, a crowd gasping in relief. No clear words, no music."),
  fx("num-snakes", "Venomous snakes hissing and slithering over sand and stones all around a camp, people crying out in fear. No clear words, no music."),
  fx("num-donkey", "A donkey braying and refusing to move on a narrow path between stone walls, a stick striking it three times, hooves scraping, a man's foot crushed against a wall. No clear words, no music."),
];

export const NUMBERS_TRAILER: Episode = {
  id: "NUM-0", kind: "trailer", version: 2, title: "The Long Way Home", translation: "WEB", refs: ["NUM 1-36"], genre: "historical-narrative", status: "published",
  synopsis: "Free at last and almost home — until fear turns them back. Forty years in the wilderness, water from a rock, a prophet hired to curse, and a God who keeps his word.",
  setting: "The wilderness between Sinai and the plains of Moab.",
  disclaimer: "The Long Way Home is a dramatized introduction to the book of Numbers, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", spy: "support:spy-fearful", caleb: "caleb@trailer", people: "support:israel", donkey: "support:donkey", balaam: "balaam@trailer", aaron: "aaron@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...GENESIS_TRAILER.sounds.filter((s) => s.id.startsWith("gen-")), ...EXODUS_TRAILER.sounds.filter((s) => s.id.startsWith("exo-")), ...NUMBERS_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Numbers", "The road", "NUM 9-10", "Free, guided by cloud and fire, almost home.", "open-plain-night", [env("b1-camp", "num-camp", -24, { from: "1.3" }), mus("b1-motif", "mus-num-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      V("1.3", "[intimate, deliberate] Free at last. A cloud by day. Fire by night.", "Reflects Numbers 9:15–23.", { gap: 0.5 }),
      V("1.4", "[warm, low] And the promised land… just ahead.", "Reflects Numbers 10:11–13, 29 and 13:1–2.", { gap: 1.4 }),
    ]),
    sc("s2", "Fear", "NUM 13-14", "Twelve spies, ten afraid — and a generation turned back.", "open-plain-night", [env("b2-camp", "num-camp", -26), mus("b2-mus", "mus-job-court", -17)], [
      L("2.1", "spy", "NUM 13:33", "[afraid, hushed] We were in our own sight as grasshoppers,", { distance: "mid", gap: 0.4 }),
      L("2.2", "caleb", "NUM 13:30", "[bold, urgent] Let’s go up at once, and possess it; for we are well able to overcome it!", { gap: 0.5 }),
      S("2.3", "num-murmur", "The whole congregation wept that night and murmured (14:1–2).", { distance: "mid", gain: -5, seconds: 4.0, gap: 0 }),
      L("2.4", "people", "NUM 14:2", "[bitter, wailing] We wish that we had died in the land of Egypt,", { at: "2.3.start", offset: 1.6, distance: "mid", gap: 0.6 }),
      G("2.5", "NUM 14:33", "[grave] Your children shall be wanderers in the wilderness forty years,", { gap: 1.4 }),
    ]),
    sc("s3", "The wilderness", "NUM 20-21", "Water from the rock; snakes in the camp; a sign to look at and live.", "open-plain-night", [env("b3-wind", "loc-kt-wind", -22), mus("b3-motif", "mus-num-motif", -16, { skip: 30, fadeIn: 2, to: "3.4" })], [
      V("3.1", "[low] Forty years of dust… and thirst… and second chances.", "Reflects Numbers 14:33–34 and 20–21.", { gap: 0.2 }),
      S("3.2", "num-rock", "Moses struck the rock twice, and water came out abundantly (20:11).", { distance: "mid", gain: -4, seconds: 4.5, gap: 0.2 }),
      S("3.3", "num-snakes", "The LORD sent venomous snakes among the people (21:6).", { distance: "near", gain: -5, seconds: 4.0, gap: 0 }),
      G("3.4", "NUM 21:8", "[urgent, gentle] everyone who is bitten, when he sees it, shall live.", { at: "3.3.start", offset: 2.4, gap: 1.2 }),
    ]),
    sc("s4", "A prophet for hire", "NUM 22-24", "A king pays a prophet to curse them; a donkey speaks; the curse becomes a blessing.", "mountain", [env("b4-wind", "loc-kt-wind", -26)], [
      V("4.1", "[wry, low] A king hired a prophet… to curse them.", "Reflects Numbers 22:4–6.", { gap: 0 }),
      S("4.2", "num-donkey", "Balaam struck the donkey three times on the narrow path (22:23–27).", { distance: "near", gain: -4, seconds: 4.0, gap: 0 }),
      L("4.3", "donkey", "NUM 22:28", "[indignant] What have I done to you, that you have struck me these three times?", { at: "4.2.start", offset: 2.6, gap: 0.8 }),
      L("4.4", "balaam", "NUM 23:19", "[awed, slow] God is not a man, that he should lie,", { gap: 0.6 }),
      L("4.5", "balaam", "NUM 24:17", "[visionary, rising] A star will come out of Jacob. A scepter will rise out of Israel,", { gap: 1.4 }),
    ]),
    sc("s5", "The blessing", "NUM 6", "The blessing God gave his priests to speak over his people.", "small-house", [mus("b5-motif", "mus-num-motif", -13, { skip: 45, fadeIn: 2.5, tail: 1.5 })], [
      L("5.1", "aaron", "NUM 6:24-26", "[tender, steady] The LORD bless you, and keep you. The LORD make his face to shine on you, and be gracious to you. The LORD lift up his face toward you, and give you peace.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s6", "Numbers", "NUM 1-36", "The Long Way Home", "Through every wilderness, God keeps his word.", "The book’s closing statement, reflecting Numbers 23:19, 14:8–9 and 6:24–26."),
  ],
};
