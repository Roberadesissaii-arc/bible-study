// The Big Picture — Paul’s letters, Romans to Colossians (v1, 28 Nov 2026; owner: "continue for the rest of them").
// Letters, not stories, so each trailer sets the scene in a line or two (who is writing, to whom, from where) and lets
// Paul speak the heart of the letter. Each has its own 45 s motif; the scroll-and-pen effect is the one 1 Chronicles
// made (cached). Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's
// lines are "dramatized" with the passages they reflect.
import type { Episode, Sound } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { CHRONICLES1_TRAILER } from "./chronicles1-trailer";
import { KIT_LOCAL, L, S, V, closing, env, motif, mus, opening, sc } from "./trailer-kit";

const BASE: Sound[] = [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...CHRONICLES1_TRAILER.sounds.filter((s) => s.id === "1ch-scroll")];
const MIX = { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 };
const note = (book: string, title: string) => `${title} is a dramatized introduction to the book of ${book}, inspired by Scripture. It is not a word-for-word reading of the Bible.`;
const pen = (id: string, why: string) => S(id, "1ch-scroll", why, { distance: "near", gain: -9, seconds: 3.5, gap: 0 });

export const ROMANS_TRAILER: Episode = {
  id: "ROM-0", kind: "trailer", version: 1, title: "Nothing Can Separate Us", translation: "WEB", refs: ["ROM 1-16"], genre: "epistle", status: "published",
  synopsis: "Paul writes to the church in the capital of the world: all have sinned, Christ died for us while we were sinners, and nothing can separate us from God’s love.",
  setting: "A letter from Corinth to the believers in Rome.", disclaimer: note("Romans", "Nothing Can Separate Us"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-rom-motif", 45, "Romans", "0–15 s: grave and searching, low strings and a steady pulse (all have sinned and fall short). 15–30 s: a warm, astonished turn, strings blossoming (while we were yet sinners, Christ died for us). 30–45 s: triumphant and unshakable, full strings and brass rising to a confident close (nothing can separate us from God's love).")],
  mix: MIX,
  scenes: [
    opening("Romans", "The Good News", "ROM 1-3", "A letter to Rome.", "small-house", [env("b1-room", "loc-kt-room", -26, { from: "1.3" }), mus("b1-motif", "mus-rom-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.5" })], [
      pen("1.3", "Paul writes to the believers in Rome (1:7)."),
      L("1.4", "paul", "ROM 1:16", "[fervent] For I am not ashamed of the Good News of Christ, because it is the power of God for salvation for everyone who believes,", { at: "1.3.start", offset: 1.0, gap: 0.5 }),
      L("1.5", "paul", "ROM 3:23", "[grave] for all have sinned, and fall short of the glory of God;", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Grace", "ROM 5-8", "A gift no one earns.", "small-house", [mus("b2-motif", "mus-rom-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.3" })], [
      L("2.1", "paul", "ROM 5:8", "[warm, wondering] But God commends his own love toward us, in that while we were yet sinners, Christ died for us.", { gap: 0.5 }),
      L("2.2", "paul", "ROM 6:23", "[clear] For the wages of sin is death, but the free gift of God is eternal life in Christ Jesus our Lord.", { gap: 0.5 }),
      L("2.3", "paul", "ROM 8:1", "[relieved, joyful] There is therefore now no condemnation to those who are in Christ Jesus,", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Love", "ROM 8", "Nothing can separate us.", "palace-hall", [mus("b3-motif", "mus-rom-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "ROM 8:38-39", "[rising, triumphant] For I am persuaded that neither death, nor life, nor angels, nor principalities, nor things present, nor things to come, nor powers, nor height, nor depth, nor any other created thing will be able to separate us from God’s love which is in Christ Jesus our Lord.", { gap: 1.6 }),
    ]),
    closing("s4", "Romans", "ROM 1-16", "Nothing Can Separate Us", "Saved by grace, held by a love that will not let go.", "The book’s closing statement, reflecting Romans 5:8 and 8:38–39."),
  ],
};

export const CORINTHIANS1_TRAILER: Episode = {
  id: "1CO-0", kind: "trailer", version: 1, title: "The Greatest of These", translation: "WEB", refs: ["1CO 1-16"], genre: "epistle", status: "published",
  synopsis: "A gifted, divided church in a proud port city hears about the foolishness of the cross, one body with many parts, love that never fails, and death losing its sting.",
  setting: "A letter from Ephesus to the church in Corinth.", disclaimer: note("1 Corinthians", "The Greatest of These"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-1co-motif", 45, "1 Corinthians", "0–15 s: a busy, quarrelsome port-city rhythm that falls quiet before a solemn chord (a divided church; the word of the cross). 15–30 s: tender and lyrical, a simple, beautiful melody on harp and strings (love is patient, love is kind). 30–45 s: victorious and bright, trumpets and choir (death, where is your sting?).")],
  mix: MIX,
  scenes: [
    opening("1 Corinthians", "The cross", "1CO 1", "A divided church.", "city-street-stone", [env("b1-city", "loc-kt-steps", -26, { from: "1.3", to: "1.3" }), mus("b1-motif", "mus-1co-motif", -15, { from: "1.3", fadeIn: 2, to: "1.4" })], [
      V("1.3", "[low] A gifted church. A proud city. And a church tearing itself apart.", "Reflects 1 Corinthians 1:10–12.", { gap: 0.5 }),
      L("1.4", "paul", "1CO 1:18", "[firm] For the word of the cross is foolishness to those who are dying, but to us who are being saved it is the power of God.", { gap: 1.0 }),
      L("1.5", "paul", "1CO 12:27", "[warm] Now you are the body of Christ, and members individually.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Love", "1CO 13", "The more excellent way.", "small-house", [mus("b2-motif", "mus-1co-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "paul", "1CO 13:4", "[gentle, tender] Love is patient and is kind. Love doesn’t envy. Love doesn’t brag, is not proud,", { distance: "close", gap: 0.5 }),
      L("2.2", "paul", "1CO 13:13", "[warm, sure] But now faith, hope, and love remain—these three. The greatest of these is love.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s3", "Victory", "1CO 15", "Raised on the third day.", "palace-hall", [mus("b3-motif", "mus-1co-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "1CO 15:3-4", "[solemn, rising] that Christ died for our sins according to the Scriptures, that he was buried, that he was raised on the third day according to the Scriptures,", { gap: 0.4 }),
      L("3.2", "paul", "1CO 15:55", "[triumphant] Death, where is your sting? Hades, where is your victory?", { gap: 1.6 }),
    ]),
    closing("s4", "1 Corinthians", "1CO 1-16", "The Greatest of These", "Gifts will pass. Love will never fail.", "The book’s closing statement, reflecting 1 Corinthians 13:8–13."),
  ],
};

export const CORINTHIANS2_TRAILER: Episode = {
  id: "2CO-0", kind: "trailer", version: 1, title: "Treasure in Clay Jars", translation: "WEB", refs: ["2CO 1-13"], genre: "epistle", status: "published",
  synopsis: "Paul’s most personal letter: hardships, weakness and a thorn that won’t leave — and a God whose power is made perfect in weakness.",
  setting: "A letter from Macedonia to the church in Corinth.", disclaimer: note("2 Corinthians", "Treasure in Clay Jars"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer", jesus: "jesus@trailer" },
  sounds: [...BASE, motif("mus-2co-motif", 45, "2 Corinthians", "0–15 s: fragile and intimate, a cracked, earthy clay-pot percussion under a soft ney (treasure in clay vessels). 15–30 s: aching, then strengthening, strings rising out of weakness (my grace is sufficient for you). 30–45 s: fresh and new, a bright, renewing melody (a new creation; all things have become new).")],
  mix: MIX,
  scenes: [
    opening("2 Corinthians", "Clay jars", "2CO 4", "Weak vessels, great power.", "small-house", [mus("b1-motif", "mus-2co-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "paul", "2CO 4:7", "[quiet, humble] But we have this treasure in clay vessels, that the exceeding greatness of the power may be of God and not from ourselves.", { distance: "close", gap: 0.5 }),
      L("1.4", "paul", "2CO 4:17", "[steady] For our light affliction, which is for the moment, works for us more and more exceedingly an eternal weight of glory,", { gap: 1.2 }),
    ]),
    sc("s2", "Weakness", "2CO 12", "A thorn, and an answer.", "small-house", [mus("b2-motif", "mus-2co-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      V("2.1", "[low] Three times he begged for the thorn to be taken away.", "Reflects 2 Corinthians 12:7–8.", { gap: 0.5 }),
      L("2.2", "jesus", "2CO 12:9", "[gentle, sure] My grace is sufficient for you, for my power is made perfect in weakness.", { space: "heavenly", gap: 1.2 }),
    ]),
    sc("s3", "New", "2CO 5", "A new creation.", "camp-morning", [mus("b3-motif", "mus-2co-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "2CO 5:17", "[joyful, bright] Therefore if anyone is in Christ, he is a new creation. The old things have passed away. Behold, all things have become new.", { gap: 1.6 }),
    ]),
    closing("s4", "2 Corinthians", "2CO 1-13", "Treasure in Clay Jars", "God’s power shines brightest through our weakness.", "The book’s closing statement, reflecting 2 Corinthians 4:7 and 12:9."),
  ],
};

export const GALATIANS_TRAILER: Episode = {
  id: "GAL-0", kind: "trailer", version: 1, title: "Free", translation: "WEB", refs: ["GAL 1-6"], genre: "epistle", status: "published",
  synopsis: "An urgent, fiery letter: the good news is grace, not rules. Christ lives in me — so stand firm in freedom, and let the Spirit grow his fruit.",
  setting: "A letter to the churches of Galatia.", disclaimer: note("Galatians", "Free"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-gal-motif", 45, "Galatians", "0–15 s: urgent and fiery, quick, insistent strings (a different gospel? no!). 15–30 s: intimate and devoted, a warm, personal melody (Christ lives in me). 30–45 s: a joyful release, chains-breaking percussion into a bright, flowing, fruitful close (stand firm in liberty; the fruit of the Spirit).")],
  mix: MIX,
  scenes: [
    opening("Galatians", "Urgent", "GAL 1-2", "No other gospel.", "small-house", [mus("b1-motif", "mus-gal-motif", -15, { from: "1.3", fadeIn: 1.5, to: "1.3" })], [
      pen("1.3", "Paul writes in his own hand (6:11)."),
      V("1.4", "[low, urgent] An angry letter. Written fast. Because the good news itself was at stake.", "Reflects Galatians 1:6–9 and 6:11.", { at: "1.3.start", offset: 0.8, gap: 0.5 }),
      L("1.5", "paul", "GAL 2:20", "[fervent, close] I have been crucified with Christ, and it is no longer I who live, but Christ lives in me.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Free", "GAL 5", "Stand firm.", "camp-morning", [mus("b2-motif", "mus-gal-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("2.1", "paul", "GAL 5:1", "[ringing, bold] Stand firm therefore in the liberty by which Christ has made us free,", { gap: 0.6 }),
      L("2.2", "paul", "GAL 5:22-23", "[warm, flowing] But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faith, gentleness, and self-control.", { gap: 1.6 }),
    ]),
    closing("s3", "Galatians", "GAL 1-6", "Free", "Christ has set us free. Live by the Spirit.", "The book’s closing statement, reflecting Galatians 5:1 and 5:25."),
  ],
};

export const EPHESIANS_TRAILER: Episode = {
  id: "EPH-0", kind: "trailer", version: 1, title: "By Grace", translation: "WEB", refs: ["EPH 1-6"], genre: "epistle", status: "published",
  synopsis: "From a prison cell, Paul writes of riches in Christ: saved by grace, made God’s workmanship, and armed to stand.",
  setting: "A letter from prison to the believers in Ephesus.", disclaimer: note("Ephesians", "By Grace"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-eph-motif", 45, "Ephesians", "0–15 s: rich and heavenly, a flowing, abundant melody with harp and choir (every spiritual blessing; by grace you have been saved). 15–30 s: crafted and purposeful, a careful, building melody like an artisan at work (we are his workmanship). 30–45 s: strong and martial, steady drums and noble brass (put on the whole armor of God).")],
  mix: MIX,
  scenes: [
    opening("Ephesians", "Grace", "EPH 2", "A gift.", "small-house", [env("b1-room", "loc-kt-room", -27, { from: "1.3" }), mus("b1-motif", "mus-eph-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "paul", "EPH 2:8-9", "[warm, clear] for by grace you have been saved through faith, and that not of yourselves; it is the gift of God, not of works, that no one would boast.", { gap: 0.5 }),
      L("1.4", "paul", "EPH 2:10", "[wondering] For we are his workmanship, created in Christ Jesus for good works,", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Abundantly", "EPH 3", "A prayer from prison.", "small-house", [mus("b2-motif", "mus-eph-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.1" })], [
      L("2.1", "paul", "EPH 3:20", "[rising, worshipful] Now to him who is able to do exceedingly abundantly above all that we ask or think,", { gap: 1.2 }),
    ]),
    sc("s3", "Stand", "EPH 6", "The armor of God.", "wall-exterior", [mus("b3-motif", "mus-eph-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "EPH 6:10-11", "[strong, rallying] Finally, be strong in the Lord and in the strength of his might. Put on the whole armor of God, that you may be able to stand against the wiles of the devil.", { gap: 1.6 }),
    ]),
    closing("s4", "Ephesians", "EPH 1-6", "By Grace", "Saved by grace, made new, and made strong to stand.", "The book’s closing statement, reflecting Ephesians 2:8–10 and 6:10–11."),
  ],
};

export const PHILIPPIANS_TRAILER: Episode = {
  id: "PHP-0", kind: "trailer", version: 1, title: "Rejoice", translation: "WEB", refs: ["PHP 1-4"], genre: "epistle", status: "published",
  synopsis: "Chained in prison, Paul writes the most joyful letter of all: to live is Christ, every knee will bow, and the peace of God guards your heart.",
  setting: "A letter from prison to the church in Philippi.", disclaimer: note("Philippians", "Rejoice"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-php-motif", 45, "Philippians", "0–15 s: a prison cell, dim and still, but a warm melody glowing through (for to me to live is Christ). 15–30 s: humble then exalted, a descending line that turns into a majestic rise (he humbled himself; every knee should bow). 30–45 s: radiant, peaceful joy, light strings and a singing melody (rejoice in the Lord always; the peace of God).")],
  mix: MIX,
  scenes: [
    opening("Philippians", "Chains", "PHP 1", "Joy in a prison cell.", "small-house", [mus("b1-motif", "mus-php-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      V("1.3", "[low] A prisoner in chains… writing about joy.", "Reflects Philippians 1:12–14.", { gap: 0.5 }),
      L("1.4", "paul", "PHP 1:21", "[quiet, sure] For to me to live is Christ, and to die is gain.", { distance: "close", gap: 1.2 }),
    ]),
    sc("s2", "Every knee", "PHP 2", "Humbled, then exalted.", "palace-hall", [mus("b2-motif", "mus-php-motif", -15, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      L("2.1", "paul", "PHP 2:8", "[slow, reverent] he humbled himself, becoming obedient to the point of death, yes, the death of the cross.", { gap: 0.5 }),
      L("2.2", "paul", "PHP 2:10-11", "[rising, majestic] that at the name of Jesus every knee should bow, of those in heaven, those on earth, and those under the earth, and that every tongue should confess that Jesus Christ is Lord, to the glory of God the Father.", { gap: 1.2 }),
    ]),
    sc("s3", "Rejoice", "PHP 4", "Peace that guards.", "camp-morning", [mus("b3-motif", "mus-php-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "PHP 4:4", "[joyful] Rejoice in the Lord always! Again I will say, “Rejoice!”", { gap: 0.5 }),
      L("3.2", "paul", "PHP 4:7", "[gentle, warm] And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.", { distance: "close", gap: 1.6 }),
    ]),
    closing("s4", "Philippians", "PHP 1-4", "Rejoice", "Joy is not found in circumstances, but in Christ.", "The book’s closing statement, reflecting Philippians 1:21 and 4:4."),
  ],
};

export const COLOSSIANS_TRAILER: Episode = {
  id: "COL-0", kind: "trailer", version: 1, title: "Before All Things", translation: "WEB", refs: ["COL 1-4"], genre: "epistle", status: "published",
  synopsis: "To a small church tempted by empty philosophies, Paul writes of Christ supreme: the image of the invisible God, the one in whom all things hold together.",
  setting: "A letter from prison to the church in Colossae.", disclaimer: note("Colossians", "Before All Things"),
  cast: { narrator: "narrator:trailer", paul: "paul@trailer" },
  sounds: [...BASE, motif("mus-col-motif", 45, "Colossians", "0–15 s: cosmic and majestic, vast slow strings and a choir like starlight (the image of the invisible God). 15–30 s: everything held together, interlocking melodies that resolve into one (in him all things are held together). 30–45 s: upward and steady, a lifting melody (set your mind on things above).")],
  mix: MIX,
  scenes: [
    opening("Colossians", "Supreme", "COL 1", "Christ above all.", "heavenly", [mus("b1-motif", "mus-col-motif", -15, { from: "1.3", fadeIn: 2.5, to: "1.4" })], [
      L("1.3", "paul", "COL 1:15", "[reverent, majestic] He is the image of the invisible God, the firstborn of all creation.", { gap: 0.5 }),
      L("1.4", "paul", "COL 1:16-17", "[rising] All things have been created through him and for him. He is before all things, and in him all things are held together.", { gap: 1.2 }),
    ]),
    sc("s3", "Above", "COL 3", "A new mind.", "camp-morning", [mus("b3-motif", "mus-col-motif", -13, { skip: 30, fadeIn: 1.5, tail: 1.5 })], [
      L("3.1", "paul", "COL 3:2", "[warm, urging] Set your mind on the things that are above, not on the things that are on the earth.", { gap: 0.5 }),
      L("3.2", "paul", "COL 3:23", "[steady] And whatever you do, work heartily, as for the Lord and not for men,", { distance: "close", gap: 1.6 }),
    ]),
    closing("s4", "Colossians", "COL 1-4", "Before All Things", "Christ is first in everything, and he is enough.", "The book’s closing statement, reflecting Colossians 1:15–18."),
  ],
};
