// The Big Picture — 1 Samuel, "The Heart of a King" (v1, 28 Nov 2026; owner: "create for all of the books"). A prayer
// answered → A boy called → A king demanded → A shepherd chosen → A giant → A king’s jealousy and fall. Every Scripture
// line is word for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the
// passages they reflect.
import type { Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { G, KIT_LOCAL, L, S, V, bedSound, closing, env, fx, motif, mus, opening, sc } from "./trailer-kit";

const SAMUEL1_SOUNDS = [
  motif("mus-1sa-motif", 60, "1 Samuel", "0–15 s: a tender prayer, a solo ney, hushed (Hannah, a child given). 15–30 s: regal and uneasy, low brass and strings (Israel demands a king; Saul). 30–45 s: a young shepherd’s melody turned heroic, driving frame drums (David and Goliath). 45–60 s: dark and tragic, the melody slowed under a lament, then a faint hopeful turn (Saul’s fall; a king after God’s heart)."),
  bedSound("1sa-valley", "Two armies facing each other across a valley: banners snapping in wind, armour shifting, spears tapping shields, a murmur of thousands of soldiers, a stream below."),
  fx("1sa-sling", "A sling whirling faster and faster, a stone released with a sharp snap, a heavy thud, and a giant crashing to the ground in armour, then a vast army roaring. No clear words, no music."),
  fx("1sa-spear", "A spear hurled across a room and striking deep into a wooden wall with a heavy thud, a harp string snapping, footsteps running away. No voices, no music."),
];

export const SAMUEL1_TRAILER: Episode = {
  id: "1SA-0", kind: "trailer", version: 2, title: "The Heart of a King", translation: "WEB", refs: ["1SA 1-31"], genre: "historical-narrative", status: "published",
  synopsis: "A barren woman’s prayer, a boy who hears God in the night, a people who demand a king — and a shepherd chosen for his heart, facing a giant and a jealous king.",
  setting: "Shiloh, Ramah, Bethlehem, the valley of Elah and the wilderness of Judah.",
  disclaimer: "The Heart of a King is a dramatized introduction to the book of 1 Samuel, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", hannah: "hannah@trailer", boy: "samuel@young", people: "support:israel", samuel: "samuel@old", goliath: "goliath@trailer", david: "david@trailer", women: "support:women-singers" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...SAMUEL1_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("1 Samuel", "A prayer answered", "1SA 1", "A woman weeping in the house of God, and a son given.", "small-house", [env("b1-room", "loc-kt-room", -26, { from: "1.3" }), mus("b1-motif", "mus-1sa-motif", -15, { from: "1.3", fadeIn: 3, to: "1.4" })], [
      V("1.3", "[intimate, deliberate] A woman weeping in the house of God… praying for a son.", "Reflects 1 Samuel 1:9–11.", { gap: 0.5 }),
      L("1.4", "hannah", "1SA 1:27", "[joyful, tearful] I prayed for this child, and the LORD has given me my petition which I asked of him.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "A boy called", "1SA 3", "A voice in the night.", "small-house", [env("b2-room", "loc-kt-room", -26), mus("b2-mus", "mus-job-court", -17)], [
      G("2.1", "1SA 3:10", "[soft, calling] Samuel! Samuel!", { gap: 0.6 }),
      L("2.2", "boy", "1SA 3:10", "[young, hushed] Speak; for your servant hears.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "A king demanded", "1SA 8-15", "A king like all the nations — and his disobedience.", "palace-hall", [mus("b3-motif", "mus-1sa-motif", -15, { skip: 15, fadeIn: 2, to: "3.4" })], [
      L("3.1", "people", "1SA 8:5", "[demanding] Now make us a king to judge us like all the nations.", { distance: "mid", gap: 0.4 }),
      G("3.2", "1SA 8:7", "[grave, sorrowful] they have not rejected you, but they have rejected me as the king over them.", { gap: 0.6 }),
      V("3.3", "[low] They got their king. Tall. Handsome. And disobedient.", "Reflects 1 Samuel 9:2 and 15:1–23.", { gap: 0.4 }),
      L("3.4", "samuel", "1SA 15:22", "[stern, sorrowful] Behold, to obey is better than sacrifice,", { distance: "close", gap: 1.0 }),
    ]),
    sc("s4", "A shepherd chosen", "1SA 16", "Not the tallest son, but the youngest.", "camp-morning", [env("b4-sheep", "job-estate", -26)], [
      G("4.1", "1SA 16:7", "[gentle, majestic] For man looks at the outward appearance, but the LORD looks at the heart.", { gap: 0.6 }),
      V("4.2", "[warm] And he chose a shepherd boy… out in the fields.", "Reflects 1 Samuel 16:11–13.", { gap: 1.0 }),
    ]),
    sc("s5", "A giant", "1SA 17-18", "A champion’s challenge, a sling, and a song.", "open-plain-night", [env("b5-valley", "1sa-valley", -22, { to: "5.3" }), mus("b5-motif", "mus-1sa-motif", -14, { skip: 30, fadeIn: 1.5, to: "5.5" })], [
      L("5.1", "goliath", "1SA 17:10", "[booming, mocking] I defy the armies of Israel today!", { distance: "mid", space: "mountain", gap: 0.5 }),
      L("5.2", "david", "1SA 17:45", "[young, bold] You come to me with a sword, with a spear, and with a javelin; but I come to you in the name of the LORD of Armies,", { gap: 0.2 }),
      S("5.3", "1sa-sling", "David slung a stone and struck the Philistine; he fell on his face (17:49).", { distance: "near", gain: -3, seconds: 5.0, gap: 0 }),
      L("5.5", "women", "1SA 18:7", "[singing, joyful] Saul has slain his thousands, and David his ten thousands.", { at: "5.3.end", offset: 0.2, distance: "mid", gap: 0.8 }),
    ]),
    sc("s6", "A king’s jealousy", "1SA 18-31", "A spear, a cave, and a king’s fall.", "palace-hall", [mus("b6-motif", "mus-1sa-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      V("6.1", "[low] A jealous king. A hunted friend.", "Reflects 1 Samuel 18:8–12 and 19:10.", { gap: 0 }),
      S("6.2", "1sa-spear", "Saul threw his spear at David; he slipped away (19:10).", { distance: "near", gain: -4, seconds: 3.5, gap: 0.4 }),
      L("6.3", "david", "1SA 24:6", "[whispering, firm] The LORD forbid that I should do this thing to my lord, the LORD’s anointed,", { distance: "close", space: "wall-exterior", gap: 0.8 }),
      V("6.4", "[grave] And on Mount Gilboa… the first king fell.", "Reflects 1 Samuel 31:1–6.", { gap: 1.6 }),
    ]),
    closing("s7", "1 Samuel", "1SA 1-31", "The Heart of a King", "God does not see as man sees. He looks at the heart.", "The book’s closing statement, reflecting 1 Samuel 16:7."),
  ],
};
