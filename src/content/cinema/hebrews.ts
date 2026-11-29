// Bible Cinema — Hebrews 1, "God Has Spoken". Script v1 (29 Nov 2026; owner: "create Bible Cinema for Hebrews…
// exactly like Daniel… when it starts, it doesn't have to whisper the title… generate the first chapter"). Every verse
// of the chapter is here, word for word from the WEB. George narrates as in Daniel; the Father's words to the Son
// (1:5–13, the Psalms and Prophets the writer quotes) are spoken by the LORD's own voice, with the heavenly treatment
// used in Job. The opening reads the title and the adaptation notice in a full voice, not whispered.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_SOUNDS } from "./job";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { ISAIAH_TRAILER } from "./isaiah-trailer";
import { HEBREWS_TRAILER } from "./letters2-trailers";
import { REVELATION_TRAILER } from "./letters3-trailers";
import { G, KIT_LOCAL, S, env, hush, mus, sc } from "./trailer-kit";

// narration in George's voice, word for word
const N = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });
// cached sounds reused from the trailers (free): the seraphim, the Hebrews and Revelation motifs
const REUSED = new Set(["isa-seraphim", "mus-heb-motif", "mus-rev-motif"]);

export const HEB_1: Episode = {
  id: "HEB-1", version: 1, title: "God Has Spoken", translation: "WEB", refs: ["HEB 1:1-14"], genre: "epistle", status: "published",
  synopsis: "God spoke long ago through the prophets — and now by his Son: the radiance of his glory, higher than the angels, enthroned forever, the same yesterday, today and forever.",
  setting: "A letter to believers tempted to turn back; the scenes move from the prophets' scrolls to the throne of heaven.",
  disclaimer: "God Has Spoken is a dramatized adaptation inspired by Hebrews chapter 1. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:george", lord: "the-lord@cinema" },
  sounds: [...DANIEL_SOUNDS, ...JOB_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL,
    ...[ISAIAH_TRAILER, HEBREWS_TRAILER, REVELATION_TRAILER].flatMap((e) => e.sounds.filter((s) => REUSED.has(s.id)))],
  mix: { duckMusic: 9, duckEnvironment: 6, musicGain: 9, environmentGain: 5 },
  scenes: [
    sc("s1", "God has spoken", "HEB 1:1-4", "The prophets long ago, and now the Son: heir of all things and the radiance of God's glory.", "small-house", [
      mus("b1-mus", "mus-heb-motif", -15, { lead: 1.0, fadeIn: 2.5, to: "1.5", fadeOut: 3 }),
    ], [
      { id: "1.0", kind: "narration", who: "narrator", text: "[warm, inviting] God Has Spoken. A dramatized adaptation, inspired by Hebrews chapter one.", cls: "dramatized", why: "Required disclaimer, read as the title in a full voice, not whispered (owner, 29 Nov 2026).", gap: 1.6 },
      N("1.2", "HEB 1:1-2", "[slow, deliberate] God, having in the past spoken to the fathers through the prophets at many times and in various ways, has at the end of these days spoken to us by his Son, whom he appointed heir of all things, through whom also he made the worlds.", { gap: 0.8 }),
      S("1.3", "job-presence", "The radiance of his glory (1:3); the swell is staging.", { distance: "mid", gain: -8, seconds: 4.0, gap: 0 }),
      N("1.4", "HEB 1:3", "[awed, rising] His Son is the radiance of his glory, the very image of his substance, and upholding all things by the word of his power, who, when he had by himself purified us of our sins, sat down on the right hand of the Majesty on high,", { at: "1.3.start", offset: 1.2, gap: 0.6 }),
      N("1.5", "HEB 1:4", "having become as much better than the angels as the more excellent name he has inherited is better than theirs.", { gap: 1.6 }),
    ]),
    sc("s2", "My Son", "HEB 1:5-6", "What God never said to an angel — and the angels commanded to worship.", "heavenly", [
      mus("b2-mus", "mus-rev-motif", -16, { skip: 15, fadeIn: 2.5, from: "2.1", fadeOut: 3 }),
    ], [
      N("2.1", "HEB 1:5", "For to which of the angels did he say at any time,", { gap: 0.5 }),
      G("2.2", "HEB 1:5", "[tender, majestic] You are my Son. Today I have become your father?", { gap: 0.6 }),
      N("2.3", "HEB 1:5", "and again,", { gap: 0.4 }),
      G("2.4", "HEB 1:5", "[warm, certain] I will be to him a Father, and he will be to me a Son?", { gap: 0.8 }),
      N("2.5", "HEB 1:6", "When he again brings in the firstborn into the world he says,", { gap: 0.4 }),
      G("2.6", "HEB 1:6", "[commanding, immense] Let all the angels of God worship him.", { gap: 0.2 }),
      S("2.7", "isa-seraphim", "The angels worship (1:6); the wings and the distant choir are staging.", { distance: "mid", gain: -5, seconds: 5.0, gap: 1.2 }),
    ]),
    sc("s3", "The throne", "HEB 1:7-9", "Angels are winds and flames; the Son's throne is forever.", "heavenly", [
      env("b3-wind", "loc-kt-wind", -27, { to: "3.2" }),
      mus("b3-mus", "mus-rev-motif", -15, { skip: 30, fadeIn: 2, from: "3.3", fadeOut: 3 }),
    ], [
      N("3.1", "HEB 1:7", "Of the angels he says,", { gap: 0.4 }),
      G("3.2", "HEB 1:7", "[grave] He makes his angels winds, and his servants a flame of fire.", { gap: 0.8 }),
      N("3.3", "HEB 1:8", "But of the Son he says,", { gap: 0.4 }),
      G("3.4", "HEB 1:8-9", "[majestic, rising] Your throne, O God, is forever and ever. The scepter of uprightness is the scepter of your Kingdom. You have loved righteousness and hated iniquity; therefore God, your God, has anointed you with the oil of gladness above your fellows.", { gap: 1.4 }),
    ]),
    sc("s4", "The same", "HEB 1:10-12", "Heaven and earth wear out like a garment; the Son does not change.", "heavenly", [
      mus("b4-mus", "mus-heb-motif", -16, { skip: 15, fadeIn: 2, from: "4.1", fadeOut: 3 }),
    ], [
      N("4.1", "HEB 1:10", "And,", { gap: 0.3 }),
      G("4.2", "HEB 1:10", "[slow, vast] You, Lord, in the beginning, laid the foundation of the earth. The heavens are the works of your hands.", { gap: 0.5 }),
      G("4.3", "HEB 1:11-12", "[tender, steady] They will perish, but you continue. They all will grow old like a garment does. You will roll them up like a mantle, and they will be changed; but you are the same. Your years won’t fail.", { gap: 1.4 }),
    ]),
    sc("s5", "At my right hand", "HEB 1:13-14", "The Son seated beside the Father; the angels sent to serve.", "heavenly", [
      mus("b5-mus", "mus-heb-motif", -14, { skip: 30, fadeIn: 2, from: "5.1", tail: 3, fadeOut: 4 }),
    ], [
      N("5.1", "HEB 1:13", "But which of the angels has he told at any time,", { gap: 0.4 }),
      G("5.2", "HEB 1:13", "[majestic, final] Sit at my right hand, until I make your enemies the footstool of your feet?", { gap: 0.8 }),
      hush("5.3", 0.8, "A breath before the last verse (sound design)."),
      N("5.4", "HEB 1:14", "[warm, concluding] Aren’t they all serving spirits, sent out to do service for the sake of those who will inherit salvation?", { gap: 3.0 }),
    ]),
  ],
};
