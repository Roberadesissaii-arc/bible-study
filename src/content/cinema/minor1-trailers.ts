// The Big Picture — Joel, Amos, Obadiah and Jonah (v1, 28 Nov 2026; owner: "continue for the rest of them"). Short
// books, so shorter trailers, each with its own motif and sounds. Every Scripture line is word for word from the WEB
// (checked by the validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
const BASE = [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };

export const JOEL_TRAILER: Episode = {
  id: "JOL-0", kind: "trailer", version: 1, title: "The Day of the LORD", translation: "WEB", refs: ["JOL 1-3"], genre: "prophecy", status: "published",
  synopsis: "A plague of locusts strips the land bare. A call to tear your heart, a promise to restore the years — and God’s Spirit poured out on all flesh.",
  setting: "Judah after a locust plague.",
  disclaimer: "The Day of the LORD is a dramatized introduction to the book of Joel, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", joel: "joel@trailer" },
  sounds: [...BASE,
    motif("mus-jol-motif", 60, "Joel", "0–15 s: ominous and buzzing, tense tremolo strings and a low pulse like an approaching swarm (locusts). 15–30 s: a mournful call, ram's horn and slow drum (blow the trumpet; turn to me with all your heart). 30–45 s: tender and restoring, warm strings and harp (I will restore the years). 45–60 s: radiant and expansive, choir and full orchestra like wind (I will pour out my Spirit on all flesh)."),
    fx("jol-locusts", "A vast swarm of locusts approaching over fields: a rising, roaring buzz of millions of wings, crops being stripped and crackling, then the swarm passing on. No voices, no music."),
  ],
  mix: MIX,
  scenes: [
    opening("Joel", "Locusts", "JOL 1", "A land stripped bare.", "open-plain-night", [mus("b1-motif", "mus-jol-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      S("1.3", "jol-locusts", "What the swarming locust has left, the great locust has eaten (1:4).", { distance: "near", gain: -3, seconds: 5.0, gap: 0 }),
      V("1.4", "[low, ominous] Nothing left. Not a leaf. Not a grain.", "Reflects Joel 1:4–12.", { at: "1.3.end", offset: -1.0, gap: 1.2 }),
    ]),
    sc("s2", "Return", "JOL 2", "Tear your heart.", "palace-hall", [mus("b2-motif", "mus-jol-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      G("2.1", "JOL 2:12", "[urgent, tender] turn to me with all your heart, and with fasting, and with weeping, and with mourning.", { gap: 0.4 }),
      L("2.2", "joel", "JOL 2:13", "[pleading] Tear your heart and not your garments, and turn to the LORD, your God; for he is gracious and merciful,", { gap: 1.2 }),
    ]),
    sc("s3", "Restore", "JOL 2", "The years given back.", "camp-morning", [mus("b3-motif", "mus-jol-motif", -15, { skip: 30, fadeIn: 1.5, to: "3.1" })], [
      G("3.1", "JOL 2:25", "[warm, majestic] I will restore to you the years that the swarming locust has eaten,", { gap: 1.2 }),
    ]),
    sc("s4", "The Spirit", "JOL 2", "On all flesh.", "heavenly", [mus("b4-motif", "mus-jol-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      G("4.1", "JOL 2:28", "[immense, joyful] I will pour out my Spirit on all flesh; and your sons and your daughters will prophesy. Your old men will dream dreams. Your young men will see visions.", { gap: 0.6 }),
      L("4.2", "joel", "JOL 2:32", "[ringing] whoever will call on the LORD’s name shall be saved;", { gap: 1.6 }),
    ]),
    closing("s5", "Joel", "JOL 1-3", "The Day of the LORD", "Return to God, and he will restore what was lost.", "The book’s closing statement, reflecting Joel 2:12–13 and 2:25."),
  ],
};

export const AMOS_TRAILER: Episode = {
  id: "AMO-0", kind: "trailer", version: 1, title: "Let Justice Roll", translation: "WEB", refs: ["AMO 1-9"], genre: "prophecy", status: "published",
  synopsis: "A shepherd from Tekoa is sent north to a rich and comfortable kingdom with a plumb line and a roar: seek God, and let justice roll on like rivers.",
  setting: "Bethel and Samaria, in a time of wealth and injustice.",
  disclaimer: "Let Justice Roll is a dramatized introduction to the book of Amos, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", amos: "amos@trailer" },
  sounds: [...BASE,
    motif("mus-amo-motif", 60, "Amos", "0–15 s: rustic and plain, a shepherd's reed pipe over open fields, then a sudden deep rumble (the LORD roars from Zion). 15–30 s: stark and confrontational, heavy hand drums and low strings (I hate your feasts). 30–45 s: a surging, flowing figure in the strings like a river rising (let justice roll). 45–60 s: gentle restoration, the pipe melody returning warm over strings (I will bring my people back; they will plant vineyards)."),
  ],
  mix: MIX,
  scenes: [
    opening("Amos", "A roar", "AMO 1-3", "A shepherd sent north.", "mountain", [env("b1-sheep", "job-estate", -26, { from: "1.3" }), mus("b1-motif", "mus-amo-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      L("1.3", "amos", "AMO 7:14", "[plain, blunt] I was no prophet, neither was I a prophet’s son, but I was a herdsman, and a farmer of sycamore figs;", { distance: "close", gap: 0.4 }),
      S("1.4", "trailer-boom", "The LORD will roar from Zion (1:2).", { distance: "near", gain: -3, gap: 0.2 }),
      L("1.5", "amos", "AMO 3:8", "[fierce] The lion has roared. Who will not fear? The Lord GOD has spoken. Who can but prophesy?", { gap: 1.2 }),
    ]),
    sc("s2", "Feasts", "AMO 5", "Songs God will not hear.", "palace-hall", [env("b2-feast", "dan-feast", -26, { to: "2.1" }), mus("b2-motif", "mus-amo-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      G("2.1", "AMO 5:21", "[stern, weary] I hate, I despise your feasts, and I can’t stand your solemn assemblies.", { gap: 0.4 }),
      G("2.2", "AMO 5:4", "[urgent, close] Seek me, and you will live;", { gap: 1.0 }),
    ]),
    sc("s3", "A plumb line", "AMO 7", "A wall measured.", "wall-exterior", [env("b3-wind", "loc-kt-wind", -26)], [
      G("3.1", "AMO 7:8", "[searching] Amos, what do you see?", { gap: 0.3 }),
      L("3.2", "amos", "AMO 7:8", "[quiet] A plumb line.", { distance: "close", gap: 0.4 }),
      G("3.3", "AMO 7:8", "[grave] Behold, I will set a plumb line in the middle of my people Israel.", { gap: 1.0 }),
    ]),
    sc("s4", "Justice", "AMO 5-9", "A river, and a promise.", "camp-morning", [mus("b4-motif", "mus-amo-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("4.1", "amos", "AMO 5:24", "[ringing, rising] But let justice roll on like rivers, and righteousness like a mighty stream.", { gap: 0.8 }),
      G("4.2", "AMO 9:14", "[warm] I will bring my people Israel back from captivity, and they will rebuild the ruined cities, and inhabit them;", { gap: 1.6 }),
    ]),
    closing("s5", "Amos", "AMO 1-9", "Let Justice Roll", "God is not fooled by worship without justice.", "The book’s closing statement, reflecting Amos 5:21–24."),
  ],
};

export const OBADIAH_TRAILER: Episode = {
  id: "OBA-0", kind: "trailer", version: 1, title: "The Eagle’s Nest", translation: "WEB", refs: ["OBA 1"], genre: "prophecy", status: "published",
  synopsis: "The shortest book of the Old Testament: a proud nation in its cliffs who stood by when Jerusalem fell, and a promise that the kingdom will be the LORD’s.",
  setting: "Edom, high in the rock cliffs south of Judah.",
  disclaimer: "The Eagle’s Nest is a dramatized introduction to the book of Obadiah, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", obadiah: "obadiah@trailer" },
  sounds: [...BASE,
    motif("mus-oba-motif", 45, "Obadiah", "0–15 s: proud and lofty, a high, cold horn melody over wind (a nation in the clefts of the rock). 15–30 s: the melody brought crashing down, heavy drums and falling strings (I will bring you down). 30–45 s: steady and victorious, a calm, noble close (the kingdom will be the LORD’s)."),
  ],
  mix: MIX,
  scenes: [
    opening("Obadiah", "Pride", "OBA 1", "A nation in the cliffs.", "mountain", [env("b1-wind", "loc-kt-wind", -22, { from: "1.3" }), mus("b1-motif", "mus-oba-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      L("1.3", "obadiah", "OBA 1:3", "[stern] The pride of your heart has deceived you, you who dwell in the clefts of the rock,", { gap: 0.4 }),
      G("1.4", "OBA 1:4", "[immense] Though you mount on high as the eagle, and though your nest is set among the stars, I will bring you down from there,", { gap: 0.2 }),
      S("1.5", "trailer-boom", "Edom brought down (1:4).", { distance: "near", gain: -3, gap: 1.0 }),
    ]),
    sc("s2", "The day", "OBA 1", "What you have done.", "dry", [mus("b2-motif", "mus-oba-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      L("2.1", "obadiah", "OBA 1:15", "[grave] As you have done, it will be done to you. Your deeds will return upon your own head.", { gap: 1.0 }),
    ]),
    sc("s3", "The kingdom", "OBA 1", "Mount Zion.", "heavenly", [mus("b3-motif", "mus-oba-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      exact("3.1", "OBA 1:21", "[noble, resolved] and the kingdom will be the LORD’s.", { gap: 1.6 }),
    ]),
    closing("s4", "Obadiah", "OBA 1", "The Eagle’s Nest", "No height of pride is beyond God’s reach.", "The book’s closing statement, reflecting Obadiah 1:3–4."),
  ],
};

export const JONAH_TRAILER: Episode = {
  id: "JON-0", kind: "trailer", version: 1, title: "The Runaway Prophet", translation: "WEB", refs: ["JON 1-4"], genre: "historical-narrative", status: "published",
  synopsis: "Sent east to Nineveh, Jonah runs west. A storm, a great fish, a prayer from the deep — and a city that repents, to the prophet’s dismay.",
  setting: "Joppa, the Mediterranean Sea and the great city of Nineveh.",
  disclaimer: "The Runaway Prophet is a dramatized introduction to the book of Jonah, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", jonah: "jonah@trailer" },
  sounds: [...BASE,
    motif("mus-jon-motif", 60, "Jonah", "0–15 s: a restless, fleeing melody, quick plucked strings running away (Jonah flees to Tarshish). 15–30 s: a raging sea, crashing drums and surging brass, then sinking into deep, muffled, watery tones (the storm; the great fish). 30–45 s: a prayer from the depths, a slow, echoing melody rising upward (salvation belongs to the LORD). 45–60 s: a great city humbled, solemn strings turning to a tender, questioning close (shouldn't I be concerned for Nineveh?)."),
    fx("jon-storm", "A violent storm at sea: howling wind, huge waves crashing over a wooden ship, timbers groaning and cracking, sailors shouting without clear words, then a man thrown overboard with a heavy splash. No music."),
    fx("jon-deep", "Sinking deep underwater: muffled roaring water, bubbles rising, then the enormous low swallow and gurgle of a huge sea creature, and a deep, echoing, enclosed silence. No voices, no music."),
  ],
  mix: MIX,
  scenes: [
    opening("Jonah", "Run", "JON 1", "Sent east, he runs west.", "palace-hall", [mus("b1-motif", "mus-jon-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      G("1.3", "JON 1:2", "[commanding] Arise, go to Nineveh, that great city, and preach against it,", { gap: 0.4 }),
      exact("1.4", "JON 1:3", "[quick, low] But Jonah rose up to flee to Tarshish from the presence of the LORD.", { gap: 1.0 }),
    ]),
    sc("s2", "The storm", "JON 1", "A sea that will not be calm.", "open-plain-night", [mus("b2-motif", "mus-jon-motif", -15, { skip: 15, fadeIn: 1.0, to: "2.3" })], [
      S("2.1", "jon-storm", "The LORD sent out a great wind on the sea (1:4).", { distance: "near", gain: -3, seconds: 5.0, gap: 0 }),
      L("2.2", "jonah", "JON 1:12", "[shouting, desperate] Take me up, and throw me into the sea.", { at: "2.1.start", offset: 2.0, gap: 0.2 }),
      S("2.3", "jon-deep", "The LORD prepared a huge fish to swallow up Jonah (1:17).", { at: "2.1.end", offset: -0.5, distance: "near", gain: -4, seconds: 4.5, gap: 1.0 }),
    ]),
    sc("s3", "The deep", "JON 2", "A prayer from inside the fish.", "small-house", [mus("b3-motif", "mus-jon-motif", -16, { skip: 30, fadeIn: 2, to: "3.2" })], [
      L("3.1", "jonah", "JON 2:2", "[echoing, desperate] I called because of my affliction to the LORD. He answered me.", { distance: "close", gap: 0.5 }),
      L("3.2", "jonah", "JON 2:9", "[grateful, firm] Salvation belongs to the LORD.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s4", "Nineveh", "JON 3-4", "A city repents, and a prophet sulks.", "city-street-stone", [mus("b4-motif", "mus-jon-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      L("4.1", "jonah", "JON 3:4", "[shouting, harsh] In forty days, Nineveh will be overthrown!", { distance: "mid", gap: 0.4 }),
      exact("4.2", "JON 3:10", "[warm, wondering] God saw their works, that they turned from their evil way.", { gap: 0.4 }),
      L("4.3", "jonah", "JON 4:2", "[bitter, accusing] for I knew that you are a gracious God and merciful, slow to anger, and abundant in loving kindness,", { distance: "close", gap: 0.4 }),
      hush("4.4", 0.6, "A pause before God’s question (sound design)."),
      G("4.5", "JON 4:11", "[gentle, searching] Shouldn’t I be concerned for Nineveh, that great city,", { gap: 1.6 }),
    ]),
    closing("s5", "Jonah", "JON 1-4", "The Runaway Prophet", "No one can outrun the mercy of God.", "The book’s closing statement, reflecting Jonah 4:2 and 4:11."),
  ],
};
