// Bible Cinema — the book of Job in brief ("The Big Picture"): a cinematic trailer for the whole book, offered on
// every chapter of Job beside Scripture Audio and Bible Cinema (owner, 28 Nov 2026: "like a movie trailer … what the
// book is about … a lot of sound effect, characters and everything"; a trial, Job only).
//   v1: Scripture read by the Cinema narrator with character lines — the owner: "it's basically same as the Bible
//       cinema … Someone is not introducing us." Not published.
//   v2: a real trailer. A trailer voice (not the Cinema narrator) introduces the story in short lines of its own
//       (marked "dramatized", with the passage each one sums up); booms and risers between the moments; the music up
//       front; the characters only cut in, each with one short line of Scripture, word for word. Lines word for word
//       the same as earlier recordings (text, direction, voice) come from the cache. Published ("Publish v2").
//   v3: the owner: the start still sounded like Bible Cinema (a whispered notice). It now opens with the trailer voice
//       saying "The book of Job." over a boom; the required notice moved to the very end, as a trailer's small print.
import type { Beat, Bed, Episode, Scene, Sound } from "./types";
import { JOB_MORE_SOUNDS } from "./job-chapters";

const fx = (id: string, prompt: string, extra: Partial<Sound> = {}): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "atmosphere", ...extra });
const TRAILER_SOUNDS: Sound[] = [
  ...JOB_MORE_SOUNDS,
  fx("trailer-boom", "A single huge cinematic trailer impact: a deep sub-bass boom with a metallic hit and a long dark rumbling tail that fades out. No music, no voices."),
  fx("trailer-riser", "A cinematic trailer riser: tension building over four seconds with rising strings and a whoosh, ending in a sharp impact hit. No melody, no voices."),
];

type Extra = Partial<Beat>;
/** the trailer voice's own line (not Scripture): what it sums up is given in `why` */
const V = (id: string, text: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "narration", who: "narrator", text, cls: "dramatized", why, ...extra });
const L = (id: string, who: string, ref: string, text: string, extra: Extra = {}): Beat => ({ id, kind: "line", who, text, cls: "scripture-exact", ref, distance: "near", ...extra });
const G = (id: string, ref: string, text: string, extra: Extra = {}): Beat => L(id, "lord", ref, text, { distance: "close", space: "heavenly", voiceFx: "divine", gain: 4, ...extra });
const S = (id: string, sound: string, why: string, extra: Extra = {}): Beat => ({ id, kind: "sfx", sound, cls: "action-interpreted", why, distance: "close", ...extra });
const BOOM = (id: string, extra: Extra = {}) => S(id, "trailer-boom", "A trailer impact between moments (sound design).", { gain: -2, seconds: 3.5, gap: 0, ...extra });
const RISE = (id: string, extra: Extra = {}) => S(id, "trailer-riser", "Trailer tension rising into the next moment (sound design).", { gain: -4, seconds: 4.5, gap: 0, ...extra });
const env = (id: string, sound: string, gain = -24, extra: Partial<Bed> = {}): Bed => ({ id, layer: "environment", sound, gain, lead: 0.5, fadeIn: 1.0, fadeOut: 1.0, duck: true, loop: true, ...extra });
const mus = (id: string, sound: string, gain = -12, extra: Partial<Bed> = {}): Bed => ({ id, layer: "music", sound, gain, fadeIn: 1.5, fadeOut: 1.5, duck: true, ...extra });
const sc = (id: string, title: string, ref: string, purpose: string, preset: string, beds: Bed[], beats: Beat[]): Scene => ({ id, title, ref, purpose, preset, beds, beats });

export const JOB_TRAILER: Episode = {
  id: "JOB-0", kind: "trailer", version: 3, title: "The Trial of Job", translation: "WEB", refs: ["JOB 1-42"], genre: "wisdom", status: "published",
  synopsis: "The whole book in a few minutes: a blameless man, a challenge in heaven, a single day of ruin, friends with answers, and the LORD who speaks out of the whirlwind.",
  setting: "The land of Uz, the council before the LORD, the ash heap, and the whirlwind.",
  disclaimer: "The Trial of Job is a dramatized trailer for the book of Job. It is not a word-for-word reading of the Bible.",
  cast: { narrator: "narrator:trailer", lord: "the-lord@cinema", job: "job@cinema", satan: "support:satan", wife: "jobs-wife@cinema", m4: "support:messenger-4", bildad: "support:bildad", zophar: "support:zophar" },
  sounds: TRAILER_SOUNDS,
  // the music sits up front in a trailer: it ducks only a little under the voices
  mix: { duckMusic: 5, duckEnvironment: 5, musicGain: 12, environmentGain: 4 },
  scenes: [
    sc("s1", "In the land of Uz", "JOB 1", "The trailer voice introduces Job, and the question asked in heaven.", "palace-hall", [env("b1-court", "job-court", -26), mus("b1-mus", "mus-job-court", -13, { from: "1.0", lead: 0.5, fadeIn: 2 })], [
      V("1.0", "[deep, slow] The book of Job.", "The trailer’s opening title.", { gap: 1.4 }),
      BOOM("1.1", { at: "1.0.start", offset: -0.2 }),
      V("1.2", "[deep, slow] In the land of Uz… there lived a man… blameless… and upright.", "Sums up Job 1:1.", { gap: 0.6 }),
      V("1.3", "[deep] He had everything.", "Sums up his family and wealth, Job 1:2–3.", { gap: 1.0 }),
      BOOM("1.4"),
      V("1.5", "[low, ominous] But in heaven… a question was asked.", "Introduces the council before the LORD, Job 1:6–12.", { gap: 0.5 }),
      G("1.6", "JOB 1:8", "[warm, majestic] Have you considered my servant, Job?", { gap: 0.4 }),
      L("1.7", "satan", "JOB 1:9", "[sly, probing] Does Job fear God for nothing?", { distance: "mid", gap: 0.3 }),
      RISE("1.8"),
    ]),
    sc("s2", "In a single day", "JOB 1-2", "The ruin, told in flashes.", "camp-morning", [env("b2-field", "job-field", -26), mus("b2-mus", "mus-job-calamity", -11)], [
      V("2.1", "[intense] In a single day… everything he loved…", "Introduces the four messengers, Job 1:13–19.", { gap: 0 }),
      S("2.2", "job-raid", "The Sabeans took the oxen and donkeys (1:15).", { distance: "mid", gain: -3, seconds: 2.5, gap: 0 }),
      S("2.3", "job-fire", "The fire of God fell from the sky (1:16).", { distance: "mid", gain: -3, seconds: 2.5, gap: 0 }),
      S("2.4", "job-wind", "A great wind struck the house and it fell (1:19).", { distance: "mid", gain: -2, seconds: 3.0, gap: 0 }),
      V("2.5", "[intense, low] …was taken.", "Completes the line: his flocks, his servants and his children were taken (1:13–19).", { at: "2.4.start", offset: 1.6, gap: 0.6 }),
      L("2.6", "m4", "JOB 1:19", "[barely holding together] I alone have escaped to tell you.", { gap: 1.0 }),
      L("2.7", "job", "JOB 1:21", "[quiet, grieving] The LORD gave, and the LORD has taken away.", { distance: "close", gap: 0.8 }),
      L("2.8", "wife", "JOB 2:9", "[bitter, pleading] Do you still maintain your integrity? Renounce God, and die.", { gap: 0.6 }),
      BOOM("2.9"),
    ]),
    sc("s3", "Friends with answers", "JOB 3-31", "The friends accuse; Job demands an answer.", "camp-morning", [env("b3-ashes", "job-ashes", -26), mus("b3-mus", "mus-job-worship", -12)], [
      V("3.1", "[deep] His friends came… with answers.", "Introduces Eliphaz, Bildad and Zophar and their speeches, Job 2:11 and chapters 4–25.", { gap: 0.4 }),
      L("3.2", "bildad", "JOB 8:3", "[blunt] Does God pervert justice? Or does the Almighty pervert righteousness?", { gap: 0.3, pan: 0.15 }),
      L("3.3", "zophar", "JOB 11:7", "[harsh] Can you fathom the mystery of God? Or can you probe the limits of the Almighty?", { gap: 0.6, pan: -0.15 }),
      V("3.4", "[rising] And Job… cried out to heaven.", "Introduces Job’s cry for an answer, Job 31:35.", { gap: 0.3 }),
      L("3.5", "job", "JOB 31:35", "[a cry] Let the Almighty answer me!", { distance: "close", gain: 1, gap: 0.5 }),
      RISE("3.6"),
      { id: "3.7", kind: "silence", seconds: 1.2, cls: "dramatized", why: "A hush before the answer (sound design)." },
    ]),
    sc("s4", "Out of the whirlwind", "JOB 38-42", "God answers.", "mountain", [env("b4-whirl", "job-whirlwind", -20), mus("b4-mus", "mus-job-whirlwind", -11, { tail: 5 })], [
      V("4.1", "[a hush] And then… God answered.", "Introduces the LORD answering Job out of the whirlwind, Job 38:1.", { gap: 0.2 }),
      S("4.2", "job-presence", "The LORD answers out of the whirlwind (38:1).", { at: "4.1.end", offset: -0.3, distance: "far", gain: -2 }),
      G("4.3", "JOB 38:4", "[majestic] Where were you when I laid the foundations of the earth? Declare, if you have understanding.", { gap: 0.8 }),
      L("4.4", "job", "JOB 42:5", "[awed, tender] I had heard of you by the hearing of the ear, but now my eye sees you.", { distance: "close", gap: 1.0 }),
      BOOM("4.5"),
      V("4.6", "[deep, slow] The book of Job.", "The trailer’s title.", { gap: 0.6 }),
      V("4.7", "[low, warm] Listen now… in Scripture Audio and Bible Cinema.", "Points to the chapters in this app.", { gap: 1.2 }),
      // the required notice, as a trailer’s small print at the very end (v3: the owner wanted the trailer to open with the book’s name)
      V("4.8", "[softly] A dramatized adaptation, inspired by the book of Job.", "Required disclaimer.", { gap: 4.0 }),
    ]),
  ],
};
