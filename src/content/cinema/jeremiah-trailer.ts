// The Big Picture — Jeremiah, "A Fire in My Bones" (v1, 28 Nov 2026; owner: "create for all of the books"). A boy
// called → The potter's clay → A message no one wants → The cistern → Jerusalem falls → A future and a hope, and a new
// covenant. Every Scripture line is word for word from the WEB (checked by the validator); the trailer voice's lines
// are "dramatized" with the passages they reflect.
import type { Beat, Episode } from "./types";
import { DANIEL_SOUNDS } from "./daniel-sounds";
import { JOB_MORE_SOUNDS } from "./job-chapters";
import { TRAILER_FX } from "./trailer-sounds";
import { KINGS2_TRAILER } from "./kings2-trailer";
import { G, KIT_LOCAL, L, S, V, closing, env, fx, hush, motif, mus, opening, sc } from "./trailer-kit";

const JEREMIAH_SOUNDS = [
  motif("mus-jer-motif", 60, "Jeremiah", "0–15 s: intimate and searching, a lone ney over a soft drone (a boy called before he was born). 15–30 s: urgent and burning, insistent strings and a pounding drum (a fire shut up in my bones; a message no one wants). 30–45 s: dark and collapsing, low brass and a grieving choir (the walls of Jerusalem broken down). 45–60 s: a slow dawn, warm strings and a tender melody of promise (a future and a hope; a new covenant)."),
  fx("jer-potter", "A potter's wheel turning in a small workshop: wet clay spinning under hands, a pot collapsing, then reshaped and smoothed again. No voices, no music."),
  fx("jer-cistern", "A man lowered on creaking ropes into a deep stone cistern, echoing drips, his feet sinking slowly into thick mud, the opening far above. No voices, no music."),
];
const exact = (id: string, ref: string, text: string, extra: Partial<Beat> = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "scripture-exact", ref, ...extra });

export const JEREMIAH_TRAILER: Episode = {
  id: "JER-0", kind: "trailer", version: 1, title: "A Fire in My Bones", translation: "WEB", refs: ["JER 1-52"], genre: "prophecy", status: "published",
  synopsis: "A young prophet called before birth carries a message no one wants to hear. He is mocked, thrown into a cistern, and watches Jerusalem fall — yet he speaks of a future and a hope.",
  setting: "Jerusalem in its last years before the exile.",
  disclaimer: "A Fire in My Bones is a dramatized introduction to the book of Jeremiah, inspired by Scripture. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", jeremiah: "jeremiah@trailer" },
  sounds: [...DANIEL_SOUNDS, ...JOB_MORE_SOUNDS, ...TRAILER_FX, ...KIT_LOCAL, ...KINGS2_TRAILER.sounds.filter((s) => s.id === "2ki-burning"), ...JEREMIAH_SOUNDS],
  mix: { duckMusic: 7, duckEnvironment: 6, musicGain: 10, environmentGain: 5 },
  scenes: [
    opening("Jeremiah", "A call", "JER 1", "A boy chosen before birth.", "heavenly", [mus("b1-motif", "mus-jer-motif", -15, { from: "1.3", fadeIn: 3, to: "1.5" })], [
      G("1.3", "JER 1:5", "[tender, majestic] Before I formed you in the womb, I knew you. Before you were born, I sanctified you.", { gap: 0.5 }),
      L("1.4", "jeremiah", "JER 1:6", "[young, afraid] Ah, Lord GOD! Behold, I don’t know how to speak; for I am a child.", { distance: "close", space: "small-house", gap: 0.5 }),
      G("1.5", "JER 1:9", "[gentle, firm] Behold, I have put my words in your mouth.", { gap: 1.2 }),
    ]),
    sc("s2", "The potter", "JER 18", "Clay in the potter’s hand.", "small-house", [mus("b2-motif", "mus-jer-motif", -16, { skip: 15, fadeIn: 1.5, to: "2.2" })], [
      S("2.1", "jer-potter", "The vessel was marred in the potter’s hand, and he made it again (18:3–4).", { distance: "near", gain: -6, seconds: 4.0, gap: 0 }),
      G("2.2", "JER 18:6", "[grave] Behold, as the clay in the potter’s hand, so are you in my hand, house of Israel.", { at: "2.1.start", offset: 1.8, gap: 1.2 }),
    ]),
    sc("s3", "Rejected", "JER 20-38", "Mocked, beaten, and thrown into a cistern.", "dry", [env("b3-wind", "loc-kt-wind", -26, { to: "3.2" }), mus("b3-motif", "mus-jer-motif", -15, { skip: 15, fadeIn: 1.5, to: "3.1" })], [
      L("3.1", "jeremiah", "JER 20:9", "[anguished, fierce] then there is in my heart as it were a burning fire shut up in my bones. I am weary with holding it in.", { distance: "close", gap: 0.4 }),
      S("3.2", "jer-cistern", "They let Jeremiah down with cords into the dungeon (38:6).", { distance: "near", gain: -4, seconds: 4.5, gap: 0 }),
      exact("3.3", "JER 38:6", "[low, grave] In the dungeon there was no water, but mire; and Jeremiah sank in the mire.", { at: "3.2.start", offset: 2.0, space: "small-house", gap: 1.2 }),
    ]),
    sc("s4", "The fall", "JER 39", "Jerusalem burns.", "city-street-stone", [env("b4-burn", "2ki-burning", -20, { to: "4.2" }), mus("b4-motif", "mus-jer-motif", -15, { skip: 30, fadeIn: 1.5, to: "4.3" })], [
      exact("4.1", "JER 39:8", "[grave, slow] The Chaldeans burned the king’s house and the people’s houses with fire and broke down the walls of Jerusalem.", { gap: 0.4 }),
      hush("4.2", 1.0, "Silence after the fall (sound design)."),
      V("4.3", "[low, tender] But even in the ashes… God was not finished.", "Reflects Jeremiah 29:10–14 and 31:1–40.", { gap: 0.8 }),
    ]),
    sc("s5", "A future", "JER 29-31", "A hope, and a covenant written on the heart.", "heavenly", [mus("b5-motif", "mus-jer-motif", -13, { skip: 45, fadeIn: 2, tail: 1.5 })], [
      G("5.1", "JER 29:11", "[warm, tender] thoughts of peace, and not of evil, to give you hope and a future.", { gap: 0.6 }),
      G("5.2", "JER 31:33", "[majestic, close] I will put my law in their inward parts, and I will write it in their heart. I will be their God, and they shall be my people.", { gap: 1.6 }),
    ]),
    closing("s6", "Jeremiah", "JER 1-52", "A Fire in My Bones", "Even in judgment, God plans a future and a hope.", "The book’s closing statement, reflecting Jeremiah 29:11 and 31:31–34."),
  ],
};
