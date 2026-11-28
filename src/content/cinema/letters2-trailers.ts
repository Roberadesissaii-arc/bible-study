// The Big Picture — 1 Thessalonians to Hebrews (v1, 28 Nov 2026; owner: "continue for the rest of them"). Short
// letters get short trailers and shorter motifs (30–45 s). Every Scripture line is word for word from the WEB (checked
// by the validator); the trailer voice's lines are "dramatized" with the passages they reflect.
import type { Episode, Sound } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { CHRONICLES1_TRAILER } from "./chronicles1-trailer";
import { KIT_LOCAL, L, S, V, closing, env, motif, mus, opening, sc } from "./trailer-kit";

const BASE: Sound[] = [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...CHRONICLES1_TRAILER.sounds.filter((s) => s.id === "1ch-scroll")];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };
const note = (book: string, title: string) => `${title} is a dramatized introduction to the book of ${book}, inspired by Scripture. It is not a word-for-word reading of the Bible.`;

export const THESS1_TRAILER: Episode = {
  id: "1TH-0", kind: "trailer", version: 1, title: "Caught Up Together", translation: "WEB", refs: ["1TH 1-5"], genre: "epistle", status: "published",
  synopsis: "A young church grieving its dead hears the hope of the Lord’s return — and three short commands for everyday life.",
  setting: "A letter from Corinth to the new church in Thessalonica.", disclaimer: note("1 Thessalonians", "Caught Up Together"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-1th-motif", 45, "1 Thessalonians", "0–15 s: gentle grief, a soft, consoling melody (do not grieve like those who have no hope). 15–30 s: a sudden heavenly fanfare, trumpet and choir rising into the clouds (the Lord will descend with a shout). 30–45 s: bright and simple, a light, joyful everyday melody (always rejoice; pray without ceasing).")],
  mix: MIX,
  scenes: [
    opening("1 Thessalonians", "Hope", "1TH 4", "Not like those without hope.", "open-plain-night", [mus("b1-motif", "mus-1th-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      V("1.3", "[low, gentle] A young church. Fresh graves. And a question: what happens to those who die?", "Reflects 1 Thessalonians 4:13.", { gap: 0.4 }),
      S("1.4", "trailer-riser", "God’s trumpet (4:16).", { distance: "near", gain: -5, gap: 0 }),
      L("1.5", "paul", "1TH 4:16", "[rising, joyful] For the Lord himself will descend from heaven with a shout, with the voice of the archangel and with God’s trumpet.", { gap: 0.4 }),
      L("1.6", "paul", "1TH 4:17", "[warm, sure] So we will be with the Lord forever.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Every day", "1TH 5", "Three short commands.", "camp-morning", [mus("b2-motif", "mus-1th-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "paul", "1TH 5:16", "[bright] Always rejoice.", { gap: 0.4 }),
      L("2.2", "paul", "1TH 5:17", "[warm] Pray without ceasing.", { gap: 0.4 }),
      L("2.3", "paul", "1TH 5:18", "[gentle, sure] In everything give thanks, for this is the will of God in Christ Jesus toward you.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "1 Thessalonians", "1TH 1-5", "Caught Up Together", "Our hope is the Lord’s return. Live ready, live thankful.", "The book’s closing statement, reflecting 1 Thessalonians 4:13–18 and 5:16–18."),
  ],
};

export const THESS2_TRAILER: Episode = {
  id: "2TH-0", kind: "trailer", version: 1, title: "Stand Firm", translation: "WEB", refs: ["2TH 1-3"], genre: "epistle", status: "published",
  synopsis: "A shaken church, confused about the end, is told to stand firm, keep working and trust a faithful Lord.",
  setting: "A second letter to Thessalonica.", disclaimer: note("2 Thessalonians", "Stand Firm"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-2th-motif", 30, "2 Thessalonians", "0–15 s: unsettled, a wavering, anxious figure that steadies into a firm rhythm (stand firm). 15–30 s: calm and faithful, a peaceful melody (the Lord of peace himself give you peace).")],
  mix: MIX,
  scenes: [
    opening("2 Thessalonians", "Firm", "2TH 2-3", "A shaken church.", "small-house", [mus("b1-motif", "mus-2th-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      L("1.3", "paul", "2TH 2:15", "[steady] So then, brothers, stand firm and hold the traditions which you were taught by us,", { gap: 0.4 }),
      L("1.4", "paul", "2TH 3:3", "[warm, sure] But the Lord is faithful, who will establish you and guard you from the evil one.", { gap: 1.0 }),
    ]),
    sc("s2", "Peace", "2TH 3", "A blessing.", "camp-morning", [mus("b2-motif", "mus-2th-motif", -13, { skip: 15, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "paul", "2TH 3:13", "[encouraging] But you, brothers, don’t be weary in doing what is right.", { gap: 0.5 }),
      L("2.2", "paul", "2TH 3:16", "[gentle] Now may the Lord of peace himself give you peace at all times in all ways.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "2 Thessalonians", "2TH 1-3", "Stand Firm", "The Lord is faithful. Don’t grow weary in doing good.", "The book’s closing statement, reflecting 2 Thessalonians 3:3 and 3:13."),
  ],
};

export const TIMOTHY1_TRAILER: Episode = {
  id: "1TI-0", kind: "trailer", version: 1, title: "Fight the Good Fight", translation: "WEB", refs: ["1TI 1-6"], genre: "epistle", status: "published",
  synopsis: "An old apostle writes to a young pastor: Christ came to save sinners like me, don’t let anyone despise your youth, and fight the good fight of faith.",
  setting: "A letter to Timothy, leading the church in Ephesus.", disclaimer: note("1 Timothy", "Fight the Good Fight"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-1ti-motif", 45, "1 Timothy", "0–15 s: warm and fatherly, a gentle melody (a letter to a true son in the faith). 15–30 s: humble and grateful, a quiet confession theme (Christ came to save sinners, of whom I am chief). 30–45 s: resolute and stirring, steady drums and a rising call (fight the good fight of faith).")],
  mix: MIX,
  scenes: [
    opening("1 Timothy", "Grace", "1TI 1-4", "To a young pastor.", "small-house", [env("b1-room", "loc-kt-room", -27, { from: "1.3" }), mus("b1-motif", "mus-1ti-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "paul", "1TI 1:15", "[humble, moved] that Christ Jesus came into the world to save sinners, of whom I am chief.", { distance: "close", gap: 0.5 }),
      L("1.4", "paul", "1TI 4:12", "[warm, fatherly] Let no man despise your youth; but be an example to those who believe,", { gap: 1.2 }),
    ]),
    sc("s2", "The fight", "1TI 6", "Contentment and courage.", "wall-exterior", [mus("b2-motif", "mus-1ti-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "paul", "1TI 6:6", "[calm] But godliness with contentment is great gain.", { gap: 0.5 }),
      L("2.2", "paul", "1TI 6:12", "[rallying] Fight the good fight of faith. Take hold of the eternal life to which you were called,", { gap: 1.6 }),
    ]),
    closing("s3", "1 Timothy", "1TI 1-6", "Fight the Good Fight", "Christ saves sinners. Lead his people faithfully.", "The book’s closing statement, reflecting 1 Timothy 1:15 and 6:12."),
  ],
};

export const TIMOTHY2_TRAILER: Episode = {
  id: "2TI-0", kind: "trailer", version: 1, title: "I Have Kept the Faith", translation: "WEB", refs: ["2TI 1-4"], genre: "epistle", status: "published",
  synopsis: "Paul’s last letter, from a cold Roman cell: no spirit of fear, preach the word — I have finished the race.",
  setting: "A last letter from prison in Rome to Timothy.", disclaimer: note("2 Timothy", "I Have Kept the Faith"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-2ti-motif", 45, "2 Timothy", "0–15 s: cold and lonely, a sparse melody in a stone cell (a last letter). 15–30 s: strong and urgent, a confident rhythm (power, love and self-control; preach the word). 30–45 s: a peaceful, triumphant farewell, warm strings swelling to a crown-like close (I have finished the course).")],
  mix: MIX,
  scenes: [
    opening("2 Timothy", "No fear", "2TI 1-4", "A last letter.", "small-house", [env("b1-room", "loc-kt-room", -26, { from: "1.3" }), mus("b1-motif", "mus-2ti-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      V("1.3", "[low] A cold cell in Rome. A last letter.", "Reflects 2 Timothy 1:8, 4:6 and 4:13.", { gap: 0.4 }),
      L("1.4", "paul", "2TI 1:7", "[firm, warm] For God didn’t give us a spirit of fear, but of power, love, and self-control.", { gap: 0.5 }),
      L("1.5", "paul", "2TI 4:2", "[urgent] preach the word; be urgent in season and out of season;", { gap: 1.2 }),
    ]),
    sc("s2", "Finished", "2TI 4", "The race run.", "small-house", [mus("b2-motif", "mus-2ti-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "paul", "2TI 4:7", "[aged, peaceful, triumphant] I have fought the good fight. I have finished the course. I have kept the faith.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "2 Timothy", "2TI 1-4", "I Have Kept the Faith", "Finish the race. Keep the faith. Pass it on.", "The book’s closing statement, reflecting 2 Timothy 2:2 and 4:7."),
  ],
};

export const TITUS_TRAILER: Episode = {
  id: "TIT-0", kind: "trailer", version: 1, title: "The Grace That Appeared", translation: "WEB", refs: ["TIT 1-3"], genre: "epistle", status: "published",
  synopsis: "A letter to a co-worker on the island of Crete: the grace of God has appeared, and it trains a people for good works.",
  setting: "A letter to Titus on Crete.", disclaimer: note("Titus", "The Grace That Appeared"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-tit-motif", 30, "Titus", "0–15 s: an island morning, a bright melody over soft waves (a letter to Crete). 15–30 s: warm and renewing, a gentle, washing melody (according to his mercy he saved us).")],
  mix: MIX,
  scenes: [
    opening("Titus", "Grace", "TIT 2-3", "A letter to Crete.", "camp-morning", [mus("b1-motif", "mus-tit-motif", -14, { from: "1.3", fadeIn: 2, tail: 1.5 })], [
      L("1.3", "paul", "TIT 2:11", "[warm, bright] For the grace of God has appeared, bringing salvation to all men,", { gap: 0.5 }),
      L("1.4", "paul", "TIT 3:5", "[gentle] not by works of righteousness which we did ourselves, but according to his mercy, he saved us", { distance: "close", gap: 1.6 }),
    ]),
    closing("s2", "Titus", "TIT 1-3", "The Grace That Appeared", "Saved by mercy, made ready for every good work.", "The book’s closing statement, reflecting Titus 2:11–14 and 3:5–8."),
  ],
};

export const PHILEMON_TRAILER: Episode = {
  id: "PHM-0", kind: "trailer", version: 1, title: "More Than a Slave", translation: "WEB", refs: ["PHM 1"], genre: "epistle", status: "published",
  synopsis: "A runaway slave, a wronged master and a letter from prison: receive him not as a slave, but as a beloved brother.",
  setting: "A letter from prison to Philemon in Colossae.", disclaimer: note("Philemon", "More Than a Slave"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-phm-motif", 30, "Philemon", "0–15 s: tense and personal, a hesitant melody (a runaway returning). 15–30 s: tender reconciliation, warm strings embracing (a beloved brother).")],
  mix: MIX,
  scenes: [
    opening("Philemon", "A brother", "PHM 1", "A runaway sent home.", "small-house", [mus("b1-motif", "mus-phm-motif", -14, { from: "1.3", fadeIn: 2, tail: 1.5 })], [
      S("1.3", "loc-kt-steps", "Onesimus returns to his master (1:12).", { distance: "mid", gain: -8, gap: 0 }),
      L("1.4", "paul", "PHM 1:10", "[tender, pleading] I appeal to you for my child Onesimus, whom I have become the father of in my chains,", { at: "1.3.start", offset: 1.4, distance: "close", gap: 0.5 }),
      L("1.5", "paul", "PHM 1:16", "[warm] no longer as a slave, but more than a slave, a beloved brother", { distance: "close", gap: 0.4 }),
      L("1.6", "paul", "PHM 1:17", "[warm, pleading] If then you count me a partner, receive him as you would receive me.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s2", "Philemon", "PHM 1", "More Than a Slave", "In Christ, enemies become family.", "The book’s closing statement, reflecting Philemon 1:15–17."),
  ],
};

export const HEBREWS_TRAILER: Episode = {
  id: "HEB-0", kind: "trailer", version: 1, title: "Looking to Jesus", translation: "WEB", refs: ["HEB 1-13"], genre: "epistle", status: "script-approved",
  synopsis: "To weary believers tempted to turn back: God has spoken by his Son — a greater priest, a better covenant, a cloud of faithful witnesses, and a race to run.",
  setting: "A letter to Jewish believers under pressure.", disclaimer: note("Hebrews", "Looking to Jesus"),
  cast: { narrator: "narrator:trailer", author: "support:hebrews-author" },
  sounds: [...BASE, motif("mus-heb-motif", 45, "Hebrews", "0–15 s: ancient and majestic, a temple-like choir and strings (God spoke through the prophets; now by his Son). 15–30 s: a procession of the faithful, a steady, heroic march with echoing voices (by faith Abel, Noah, Abraham, Moses). 30–45 s: a runner's resolve, driving rhythm rising to glory (looking to Jesus, the author and perfecter of faith).")],
  mix: MIX,
  scenes: [
    opening("Hebrews", "The Son", "HEB 1-4", "God has spoken.", "palace-hall", [mus("b1-motif", "mus-heb-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "author", "HEB 1:1-2", "[majestic] God, having in the past spoken to the fathers through the prophets at many times and in various ways, has at the end of these days spoken to us by his Son,", { gap: 0.5 }),
      L("1.4", "author", "HEB 4:15", "[warm, close] For we don’t have a high priest who can’t be touched with the feeling of our infirmities,", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "By faith", "HEB 11", "A cloud of witnesses.", "open-plain-night", [mus("b2-motif", "mus-heb-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "author", "HEB 11:1", "[clear] Now faith is assurance of things hoped for, proof of things not seen.", { gap: 0.4 }),
      V("2.2", "[low, rising] Abel. Noah. Abraham. Moses. Rahab. By faith.", "Reflects Hebrews 11:4–31.", { gap: 1.0 }),
    ]),
    sc("s3", "The race", "HEB 12-13", "Eyes on Jesus.", "camp-morning", [mus("b3-motif", "mus-heb-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "author", "HEB 12:1-2", "[rallying] let’s run with perseverance the race that is set before us, looking to Jesus, the author and perfecter of faith,", { gap: 0.6 }),
      L("3.2", "author", "HEB 13:8", "[steady, sure] Jesus Christ is the same yesterday, today, and forever.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s4", "Hebrews", "HEB 1-13", "Looking to Jesus", "Jesus is greater. Don’t turn back; run to him.", "The book’s closing statement, reflecting Hebrews 1:1–4 and 12:1–2."),
  ],
};
