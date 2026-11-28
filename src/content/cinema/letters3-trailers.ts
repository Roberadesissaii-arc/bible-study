// The Big Picture — James to Jude, and Revelation (v1, 28 Nov 2026; owner: "continue for the rest of them"). Short
// letters get short trailers and 30–45 s motifs; Revelation closes the whole collection. Every Scripture line is word
// for word from the WEB (checked by the validator); the trailer voice's lines are "dramatized" with the passages they
// reflect.
import type { Episode, Sound } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { JOB_SOUNDS } from "./job";
import { TRAILER_FX } from "./trailer-sounds";
import { ISAIAH_TRAILER } from "./isaiah-trailer";
import { G, KIT_LOCAL, L, S, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const BASE: Sound[] = [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };
const note = (book: string, title: string) => `${title} is a dramatized introduction to the book of ${book}, inspired by Scripture. It is not a word-for-word reading of the Bible.`;

export const JAMES_TRAILER: Episode = {
  id: "JAS-0", kind: "trailer", version: 1, title: "Faith That Works", translation: "WEB", refs: ["JAS 1-5"], genre: "epistle", status: "published",
  synopsis: "Plain, practical wisdom from the brother of Jesus: joy in trials, ask God for wisdom, be doers of the word — faith without works is dead.",
  setting: "A letter to believers scattered abroad.", disclaimer: note("James", "Faith That Works"),
  cast: { narrator: "narrator:trailer", james: "james@trailer" },
  sounds: [...BASE, motif("mus-jas-motif", 45, "James", "0–15 s: steady and resilient, a plain, earthy melody that keeps going through tension (count it all joy in trials). 15–30 s: practical and brisk, a busy working rhythm (be doers of the word). 30–45 s: warm and drawing near, a gentle, inviting close (draw near to God).")],
  mix: MIX,
  scenes: [
    opening("James", "Trials", "JAS 1", "Joy, and wisdom.", "camp-morning", [mus("b1-motif", "mus-jas-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "james", "JAS 1:2-3", "[plain, steady] Count it all joy, my brothers, when you fall into various temptations, knowing that the testing of your faith produces endurance.", { gap: 0.5 }),
      L("1.4", "james", "JAS 1:5", "[warm] But if any of you lacks wisdom, let him ask of God, who gives to all liberally and without reproach,", { gap: 1.2 }),
    ]),
    sc("s2", "Doers", "JAS 1-4", "Faith with hands and feet.", "city-street-stone", [mus("b2-motif", "mus-jas-motif", -13, { skip: 15, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "james", "JAS 1:22", "[firm] But be doers of the word, and not only hearers, deluding your own selves.", { gap: 0.4 }),
      L("2.2", "james", "JAS 2:17", "[blunt] Even so faith, if it has no works, is dead in itself.", { gap: 0.6 }),
      L("2.3", "james", "JAS 4:8", "[gentle, close] Draw near to God, and he will draw near to you.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "James", "JAS 1-5", "Faith That Works", "Real faith shows itself in how we live.", "The book’s closing statement, reflecting James 1:22 and 2:17."),
  ],
};

export const PETER1_TRAILER: Episode = {
  id: "1PE-0", kind: "trailer", version: 1, title: "A Living Hope", translation: "WEB", refs: ["1PE 1-5"], genre: "epistle", status: "published",
  synopsis: "To believers suffering far from home, Peter writes of a living hope, a word that endures forever, and a people called out of darkness into light.",
  setting: "A letter to scattered, suffering believers.", disclaimer: note("1 Peter", "A Living Hope"),
  cast: { narrator: "narrator:trailer", peter: "peter@trailer" },
  sounds: [...BASE, motif("mus-1pe-motif", 45, "1 Peter", "0–15 s: a hopeful sunrise, warm strings rising (born again to a living hope). 15–30 s: fragile then enduring, a fading flower motif answered by a strong, lasting chord (the grass withers; the word endures). 30–45 s: radiant and called out, light breaking into a confident, royal close (out of darkness into his marvelous light).")],
  mix: MIX,
  scenes: [
    opening("1 Peter", "Hope", "1PE 1", "A living hope.", "camp-morning", [mus("b1-motif", "mus-1pe-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "peter", "1PE 1:3", "[warm, rising] who according to his great mercy caused us to be born again to a living hope through the resurrection of Jesus Christ from the dead,", { gap: 0.5 }),
      L("1.4", "peter", "1PE 1:25", "[steady] but the Lord’s word endures forever.", { gap: 1.2 }),
    ]),
    sc("s2", "Called", "1PE 2-5", "Out of darkness.", "heavenly", [mus("b2-motif", "mus-1pe-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "peter", "1PE 2:9", "[ringing] But you are a chosen race, a royal priesthood, a holy nation, a people for God’s own possession, that you may proclaim the excellence of him who called you out of darkness into his marvelous light.", { gap: 0.6 }),
      L("2.2", "peter", "1PE 5:7", "[gentle, close] casting all your worries on him, because he cares for you.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "1 Peter", "1PE 1-5", "A Living Hope", "Suffering is not the end. A living hope is.", "The book’s closing statement, reflecting 1 Peter 1:3–7."),
  ],
};

export const PETER2_TRAILER: Episode = {
  id: "2PE-0", kind: "trailer", version: 1, title: "Not Slow", translation: "WEB", refs: ["2PE 1-3"], genre: "epistle", status: "script-approved",
  synopsis: "Peter’s last words: Scripture came from God, false teachers will come, and the Lord is not slow — he is patient, not wanting anyone to perish.",
  setting: "Peter’s last letter, near the end of his life.", disclaimer: note("2 Peter", "Not Slow"),
  cast: { narrator: "narrator:trailer", peter: "peter@trailer" },
  sounds: [...BASE, motif("mus-2pe-motif", 30, "2 Peter", "0–15 s: solemn and reflective, a farewell melody with a slow, timeless pulse (one day is as a thousand years). 15–30 s: patient and warm, a gentle melody growing toward glory (not wishing that anyone should perish).")],
  mix: MIX,
  scenes: [
    opening("2 Peter", "Patient", "2PE 1-3", "Last words.", "small-house", [mus("b1-motif", "mus-2pe-motif", -14, { from: "1.3", fadeIn: 2, tail: 1.5 })], [
      L("1.3", "peter", "2PE 3:8", "[aged, reflective] that one day is with the Lord as a thousand years, and a thousand years as one day.", { gap: 0.5 }),
      L("1.4", "peter", "2PE 3:9", "[warm, earnest] The Lord is not slow concerning his promise, as some count slowness; but he is patient with us, not wishing that anyone should perish, but that all should come to repentance.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s2", "2 Peter", "2PE 1-3", "Not Slow", "God’s delay is his patience. Grow in grace.", "The book’s closing statement, reflecting 2 Peter 3:9 and 3:18."),
  ],
};

export const JOHN1_TRAILER: Episode = {
  id: "1JN-0", kind: "trailer", version: 1, title: "God Is Love", translation: "WEB", refs: ["1JN 1-5"], genre: "epistle", status: "published",
  synopsis: "An old apostle writes to his children: God is light, God is love — he loved us first, and perfect love casts out fear.",
  setting: "A letter from the aged apostle John.", disclaimer: note("1 John", "God Is Love"),
  cast: { narrator: "narrator:trailer", john: "john@trailer" },
  sounds: [...BASE, motif("mus-1jn-motif", 45, "1 John", "0–15 s: pure and luminous, clear high strings (God is light). 15–30 s: tender and fatherly, a warm lullaby-like theme (see how great a love the Father has given). 30–45 s: fearless and full, the theme swelling with peace (perfect love casts out fear).")],
  mix: MIX,
  scenes: [
    opening("1 John", "Light", "1JN 1-3", "An old apostle writes.", "heavenly", [mus("b1-motif", "mus-1jn-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "john", "1JN 1:5", "[aged, clear] that God is light, and in him is no darkness at all.", { gap: 0.5 }),
      L("1.4", "john", "1JN 1:9", "[gentle] If we confess our sins, he is faithful and righteous to forgive us the sins and to cleanse us from all unrighteousness.", { gap: 0.5 }),
      L("1.5", "john", "1JN 3:1", "[wondering, tender] See how great a love the Father has given to us, that we should be called children of God!", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Love", "1JN 4", "He loved us first.", "small-house", [mus("b2-motif", "mus-1jn-motif", -13, { skip: 15, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "john", "1JN 4:8", "[warm, sure] for God is love.", { distance: "close", gap: 0.5 }),
      L("2.2", "john", "1JN 4:18", "[peaceful] There is no fear in love; but perfect love casts out fear,", { gap: 0.5 }),
      L("2.3", "john", "1JN 4:19", "[tender] We love him, because he first loved us.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s3", "1 John", "1JN 1-5", "God Is Love", "We love, because he first loved us.", "The book’s closing statement, reflecting 1 John 4:19."),
  ],
};

export const JOHN2_TRAILER: Episode = {
  id: "2JN-0", kind: "trailer", version: 1, title: "Walk in Love", translation: "WEB", refs: ["2JN 1"], genre: "epistle", status: "script-approved",
  synopsis: "A short note to a chosen lady and her children: love one another, and walk in the truth.",
  setting: "A short letter from the elder.", disclaimer: note("2 John", "Walk in Love"),
  cast: { narrator: "narrator:trailer", john: "john@trailer" },
  sounds: [...BASE, motif("mus-2jn-motif", 30, "2 John", "0–15 s: intimate and warm, a gentle letter melody (dear lady). 15–30 s: steady and loving, a walking rhythm under the melody (walk in love and truth).")],
  mix: MIX,
  scenes: [
    opening("2 John", "Love", "2JN 1", "A short note.", "small-house", [mus("b1-motif", "mus-2jn-motif", -14, { from: "1.3", fadeIn: 2, tail: 1.5 })], [
      L("1.3", "john", "2JN 1:5", "[aged, warm] but that which we had from the beginning, that we love one another.", { gap: 0.5 }),
      L("1.4", "john", "2JN 1:6", "[gentle] This is love, that we should walk according to his commandments.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s2", "2 John", "2JN 1", "Walk in Love", "Truth and love walk together.", "The book’s closing statement, reflecting 2 John 1:4–6."),
  ],
};

export const JOHN3_TRAILER: Episode = {
  id: "3JN-0", kind: "trailer", version: 1, title: "Walking in Truth", translation: "WEB", refs: ["3JN 1"], genre: "epistle", status: "script-approved",
  synopsis: "A note to a faithful friend named Gaius: no greater joy than children walking in truth — imitate what is good.",
  setting: "A short letter from the elder to Gaius.", disclaimer: note("3 John", "Walking in Truth"),
  cast: { narrator: "narrator:trailer", john: "john@trailer" },
  sounds: [...BASE, motif("mus-3jn-motif", 30, "3 John", "0–15 s: warm friendship, a bright, simple melody (beloved Gaius). 15–30 s: joyful and steady, a gentle, glowing close (no greater joy).")],
  mix: MIX,
  scenes: [
    opening("3 John", "Joy", "3JN 1", "A note to a friend.", "small-house", [mus("b1-motif", "mus-3jn-motif", -14, { from: "1.3", fadeIn: 2, tail: 1.5 })], [
      L("1.3", "john", "3JN 1:4", "[aged, joyful] I have no greater joy than this: to hear about my children walking in truth.", { gap: 0.5 }),
      L("1.4", "john", "3JN 1:11", "[gentle, firm] Beloved, don’t imitate that which is evil, but that which is good.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s2", "3 John", "3JN 1", "Walking in Truth", "Welcome God’s people, and walk in the truth.", "The book’s closing statement, reflecting 3 John 1:4–8."),
  ],
};

export const JUDE_TRAILER: Episode = {
  id: "JUD-0", kind: "trailer", version: 1, title: "Kept", translation: "WEB", refs: ["JUD 1"], genre: "epistle", status: "script-approved",
  synopsis: "A brief, urgent letter: contend for the faith — and rest in the One who is able to keep you from stumbling.",
  setting: "A short letter from Jude, brother of James.", disclaimer: note("Jude", "Kept"),
  cast: { narrator: "narrator:trailer", jude: "jude@trailer" },
  sounds: [...BASE, motif("mus-jud-motif", 30, "Jude", "0–15 s: urgent and watchful, a tense rhythm (contend earnestly for the faith). 15–30 s: a soaring doxology, choir and strings rising in praise (to him who is able to keep you).")],
  mix: MIX,
  scenes: [
    opening("Jude", "Contend", "JUD 1", "An urgent letter.", "small-house", [mus("b1-motif", "mus-jud-motif", -14, { from: "1.3", fadeIn: 1.5, tail: 1.5 })], [
      L("1.3", "jude", "JUD 1:3", "[urgent] to contend earnestly for the faith which was once for all delivered to the saints.", { gap: 0.6 }),
      L("1.4", "jude", "JUD 1:24-25", "[soaring, worshipful] Now to him who is able to keep them from stumbling, and to present you faultless before the presence of his glory in great joy, to God our Savior, who alone is wise, be glory and majesty, dominion and power, both now and forever. Amen.", { gap: 1.6 }),
    ]),
    closing("s2", "Jude", "JUD 1", "Kept", "Contend for the faith, kept by the One who is able.", "The book’s closing statement, reflecting Jude 1:3 and 1:24."),
  ],
};

export const REVELATION_TRAILER: Episode = {
  id: "REV-0", kind: "trailer", version: 1, title: "All Things New", translation: "WEB", refs: ["REV 1-22"], genre: "prophecy", status: "script-approved",
  synopsis: "An old prisoner on an island sees the risen Christ, a throne in heaven, the Lamb who was slain and a multitude no one could count — and a new heaven and a new earth.",
  setting: "The island of Patmos, and visions of heaven.", disclaimer: note("Revelation", "All Things New"),
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", jesus: "jesus@trailer", john: "john@trailer", creatures: "support:heavenly", multitude: "support:levites" },
  sounds: [...BASE, ...ISAIAH_TRAILER.sounds.filter((s) => s.id === "isa-seraphim"),
    motif("mus-rev-motif", 60, "Revelation", "0–15 s: awe and terror, a blinding fanfare and deep organ-like strings (the risen Christ among the lampstands). 15–30 s: heavenly worship, a vast choir chanting holy over shimmering harps (the throne; worthy is the Lamb). 30–45 s: a thunderous multitude, massive choir and drums like many waters (Hallelujah! the Lord reigns). 45–60 s: a new creation, tender then radiant, every tear wiped away, ending in luminous peace (behold, I am making all things new; come, Lord Jesus)."),
    fx("rev-waters", "A vast heavenly sound like many waters and mighty thunders: a huge multitude roaring in praise without clear words, rolling thunder, a great waterfall. No music melody."),
  ],
  mix: MIX,
  scenes: [
    opening("Revelation", "The risen One", "REV 1", "A vision on Patmos.", "heavenly", [env("b1-wind", "loc-kt-wind", -26, { from: "1.3", to: "1.3" }), mus("b1-motif", "mus-rev-motif", -15, { from: "1.3", fadeIn: 2, to: "1.5" })], [
      L("1.3", "john", "REV 1:17", "[aged, trembling] When I saw him, I fell at his feet like a dead man.", { distance: "close", space: "mountain", gap: 0.4 }),
      L("1.4", "jesus", "REV 1:17-18", "[immense, gentle] Don’t be afraid. I am the first and the last, and the Living one. I was dead, and behold, I am alive forever and ever.", { gap: 0.6 }),
      L("1.5", "jesus", "REV 3:20", "[close, tender] Behold, I stand at the door and knock.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "The throne", "REV 4-5", "Holy, and worthy.", "heavenly", [mus("b2-motif", "mus-rev-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      S("2.1", "isa-seraphim", "The four living creatures around the throne (4:6–8).", { distance: "mid", gain: -5, seconds: 4.0, gap: 0 }),
      L("2.2", "creatures", "REV 4:8", "[immense, chanting] Holy, holy, holy is the Lord God, the Almighty, who was and who is and who is to come!", { at: "2.1.start", offset: 1.5, gap: 0.4 }),
      L("2.3", "multitude", "REV 5:12", "[loud, worshipful] Worthy is the Lamb who has been killed to receive the power, wealth, wisdom, strength, honor, glory, and blessing!", { distance: "mid", gap: 1.0 }),
    ]),
    sc("s3", "Hallelujah", "REV 7-19", "A multitude no one could count.", "heavenly", [mus("b3-motif", "mus-rev-motif", -14, { skip: 30, fadeIn: 1, to: "3.2" })], [
      S("3.1", "rev-waters", "The voice of a great multitude, like many waters and mighty thunders (19:6).", { distance: "mid", gain: -3, seconds: 5.0, gap: 0 }),
      L("3.2", "multitude", "REV 19:6", "[thunderous, joyful] Hallelujah! For the Lord our God, the Almighty, reigns!", { at: "3.1.start", offset: 2.0, distance: "mid", gap: 1.2 }),
    ]),
    sc("s4", "All things new", "REV 21-22", "A new heaven and a new earth.", "heavenly", [mus("b4-motif", "mus-rev-motif", -13, { skip: 45, fadeIn: 1.5, tail: 1.5 })], [
      L("4.1", "john", "REV 21:1", "[wondering] I saw a new heaven and a new earth,", { distance: "close", gap: 0.4 }),
      G("4.2", "REV 21:4", "[tender, majestic] He will wipe away every tear from their eyes. Death will be no more; neither will there be mourning, nor crying, nor pain any more.", { gap: 0.6 }),
      G("4.3", "REV 21:5", "[radiant] Behold, I am making all things new.", { gap: 0.6 }),
      hush("4.4", 0.6, "A breath before the last promise (sound design)."),
      L("4.5", "jesus", "REV 22:20", "[warm, close] Yes, I am coming soon.", { distance: "close", gap: 0.4 }),
      L("4.6", "john", "REV 22:20", "[aged, longing] Amen! Yes, come, Lord Jesus!", { distance: "close", gap: 1.6 }),
    ]),
    closing("s5", "Revelation", "REV 1-22", "All Things New", "The story ends where it began — with God dwelling among his people.", "The book’s closing statement, reflecting Revelation 21:3 and Genesis 1–3."),
  ],
};
