// Teachings and podcasts for the Study Plans page (Plans · Teachings · Podcasts).
// Only list a teaching whose recording exists in Storage (teachings/<id>.mp3, made by scripts/teaching-make.mts from
// its text in teachings-text.json) and which the owner asked for. A teaching is authored, not Scripture: its notice
// says so, the voice is labelled as AI, and every quotation in its text is the WEB word for word (tests check it).
// Podcasts: still none.
import type { Ref } from "@/lib/refs";
import { R } from "@/lib/refs";
import TEXT from "./teachings-text.json";

/** a teaching's text as read, without Gemini's inline vocal tags (<short pause>, <breath>…) */
const textOf = (id: string): string[] => ((TEXT as Record<string, (string | { text: string })[]>)[id] ?? [])
  .map((p) => (typeof p === "string" ? p : p.text).replace(/\s*<[^>]+>\s*/g, " ").replace(/\s+/g, " ").trim());

/** Who is speaking. An AI voice is always labelled as one; a human speaker is named with their permission. */
export interface Speaker {
  name: string;
  /** e.g. "Narrator", "Host", "Guest teacher" */
  role?: string;
  /** true when the voice is generated (ElevenLabs), so the player can say so */
  aiVoice?: boolean;
  /** a People portrait id or a picture path */
  portrait?: string;
}

/** Fields shared by a teaching and a podcast episode. */
interface Listen {
  id: string;
  title: string;
  /** one or two sentences: what you will hear */
  blurb: string;
  /** the passages it is about; the first is the main one */
  refs: Ref[];
  speakers: Speaker[];
  /** where the recording lives in Supabase Storage, e.g. "teachings/<id>/v1/<id>.mp3" */
  audio: string;
  /** measured length of the recording, in seconds */
  seconds: number;
  /** a cover picture (public/ path); falls back to the book cover of refs[0] */
  image?: string;
  /** when it was published (ISO date and time): the newest is listed first and marked New */
  published: string;
  /** what is Scripture and what is authored, said plainly (shown under the player) */
  notice: string;
  /** a transcript, when there is one (public/ path or Storage path) */
  transcript?: string;
  /** a plan this goes with, so its sessions can link to it */
  planId?: string;
  /** the waveform: 60 bars, 0..1, measured from the recording */
  peaks?: number[];
  /** the talk as read, paragraph by paragraph */
  text?: string[];
}

/** A teaching: one talk on a passage or a theme, usually 5–15 minutes. */
export interface Teaching extends Listen {
  kind: "teaching";
  /** a one-line subtitle under the title, when there is one */
  subtitle?: string;
  /** a theme, e.g. "Prophecy and God's Sovereignty" */
  category?: string;
  /** how the recording was made: provider, model, voice and production version */
  production?: { provider: string; model: string; voice: string; version: number };
  /** e.g. "Beginner", "All levels", as plans use */
  level: string;
  /** a short series it belongs to, e.g. "The Lord's Prayer, line by line" */
  series?: string;
  /** questions to take away, like a plan session's question */
  questions?: string[];
}

/** A podcast: a show with numbered episodes, usually a conversation of 15–30 minutes. */
export interface PodcastShow {
  id: string;
  title: string;
  blurb: string;
  image?: string;
  hosts: Speaker[];
}
export interface PodcastEpisode extends Listen {
  kind: "podcast";
  showId: string;
  episode: number;
  season?: number;
}

const TEACHER: Speaker = { name: "The teacher", role: "AI voice", aiVoice: true };

export const TEACHINGS: Teaching[] = [
  {
    kind: "teaching", id: "do-not-be-afraid", title: "Do Not Be Afraid", level: "All levels",
    blurb: "Why God's people are told not to fear: not because nothing bad will happen, but because he is with them, and has called them by name.",
    refs: [R("Isaiah 43:1-3"), R("Isaiah 41:8-10")], speakers: [TEACHER],
    audio: "teachings/do-not-be-afraid.mp3", seconds: 232.2, image: "/teachings/do-not-be-afraid.webp", published: "2026-11-30T20:58:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.98, 0.25, 0.62, 0.52, 0.61, 0.72, 0.86, 0.65, 0.72, 0.53, 0.89, 0.71, 0.51, 0.8, 0.7, 0.81, 0.53, 0.44, 0.28, 0.28, 0.73, 0.35, 0.62, 0.61, 0.92, 0.77, 0.87, 0.91, 0.83, 0.96, 0.73, 0.81, 0.93, 0.94, 0.44, 0.57, 0.54, 0.33, 0.81, 0.46, 0.57, 0.73, 0.98, 0.83, 0.52, 1, 0.51, 0.4, 0.72, 0.91, 0.66, 0.96, 0.61, 0.78, 0.88, 0.63, 0.68, 0.47, 0.81, 0.76],
    text: textOf("do-not-be-afraid"),
  },
  {
    kind: "teaching", id: "sure-of-what-we-cannot-see", title: "Sure of What We Cannot See", level: "All levels", planId: "hebrews-11",
    blurb: "What faith is, from Hebrews 11: trust in the one who calls, a faith that can wait, and eyes on the city whose builder and maker is God.",
    refs: [R("Hebrews 11:1-16"), R("Hebrews 12:1-2")], speakers: [TEACHER],
    audio: "teachings/sure-of-what-we-cannot-see.mp3", seconds: 234.9, image: "/teachings/sure-of-what-we-cannot-see.webp", published: "2026-11-30T21:02:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.9, 0.46, 0.49, 0.77, 0.62, 0.25, 0.62, 0.46, 0.46, 0.42, 0.66, 0.49, 0.54, 0.55, 0.65, 0.63, 0.72, 0.75, 0.82, 0.82, 0.7, 1, 0.65, 0.65, 0.81, 0.62, 0.84, 0.56, 0.47, 0.6, 0.69, 0.68, 0.51, 0.73, 0.92, 0.62, 0.76, 0.81, 0.67, 0.62, 0.85, 0.77, 0.81, 0.79, 0.74, 0.58, 0.9, 0.73, 0.64, 0.33, 0.71, 0.8, 0.87, 0.67, 0.71, 0.57, 0.83, 0.87, 0.78, 0.76],
    text: textOf("sure-of-what-we-cannot-see"),
  },
  {
    kind: "teaching", id: "the-lord-is-my-shepherd", title: "The LORD Is My Shepherd", level: "All levels",
    blurb: "Psalm 23 line by line: rest beside still waters, a shepherd who walks with us through the darkest valley, and goodness that follows us home.",
    refs: [R("Psalms 23:1-6")], speakers: [TEACHER],
    audio: "teachings/the-lord-is-my-shepherd.mp3", seconds: 193.3, image: "/teachings/the-lord-is-my-shepherd.webp", published: "2026-11-30T22:49:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.98, 0.31, 0.49, 0.3, 0.54, 0.41, 0.54, 0.51, 0.72, 0.53, 0.38, 0.61, 0.44, 0.66, 0.6, 0.74, 0.4, 0.56, 0.56, 0.63, 0.31, 0.57, 0.89, 0.83, 0.53, 0.56, 1, 0.64, 0.58, 0.69, 0.52, 0.9, 0.52, 0.47, 0.46, 0.53, 0.9, 0.41, 0.72, 0.75, 0.61, 0.59, 0.67, 0.62, 0.65, 0.57, 0.84, 0.59, 0.8, 0.74, 0.44, 0.81, 0.67, 0.57, 0.25, 0.27, 0.41, 0.6, 0.51, 0.87],
    text: textOf("the-lord-is-my-shepherd"),
  },
  {
    kind: "teaching", id: "while-he-was-still-far-off", title: "While He Was Still Far Off", level: "All levels",
    blurb: "The lost son of Luke 15: a far country, a turning point, a father who runs to meet him, and an older brother outside the feast.",
    refs: [R("Luke 15:11-32")], speakers: [TEACHER],
    audio: "teachings/while-he-was-still-far-off.mp3", seconds: 197.6, image: "/teachings/while-he-was-still-far-off.webp", published: "2026-11-30T22:53:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.93, 0.38, 0.44, 0.45, 0.43, 0.62, 0.52, 0.53, 0.61, 0.71, 0.62, 0.67, 0.29, 0.94, 0.74, 0.49, 0.58, 0.71, 0.78, 0.65, 0.59, 0.49, 0.64, 0.25, 0.6, 0.68, 0.84, 0.48, 0.52, 0.63, 0.62, 0.71, 0.57, 0.47, 0.77, 1, 0.58, 0.29, 0.84, 0.68, 0.87, 0.56, 0.73, 0.71, 0.66, 0.85, 0.57, 0.66, 0.5, 0.78, 0.71, 0.74, 0.53, 0.31, 0.67, 0.54, 0.73, 0.53, 0.67, 0.57],
    text: textOf("while-he-was-still-far-off"),
  },
  {
    kind: "teaching", id: "jesus-wept", title: "Jesus Wept", level: "All levels",
    blurb: "At the grave of his friend Lazarus: a God who waits, weeps with the grieving, and calls the dead by name. “I am the resurrection and the life.”",
    refs: [R("John 11:17-44")], speakers: [{ name: "The teacher", role: "AI voice (Gemini)", aiVoice: true }],
    audio: "teachings/jesus-wept.mp3", seconds: 226.9, image: "/teachings/jesus-wept.webp", published: "2026-11-30T23:04:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.7, 0.57, 0.62, 0.65, 0.69, 0.58, 0.64, 0.68, 0.76, 0.65, 0.53, 0.82, 0.66, 0.65, 0.88, 0.47, 0.61, 0.59, 0.53, 0.57, 0.47, 0.76, 0.87, 0.52, 0.41, 0.32, 0.46, 0.25, 0.35, 0.27, 0.69, 0.67, 0.42, 0.49, 0.39, 0.37, 0.46, 0.57, 0.8, 0.68, 0.74, 0.82, 0.74, 0.83, 0.81, 0.64, 0.59, 0.52, 0.65, 0.69, 0.72, 0.5, 0.7, 0.76, 0.86, 0.99, 1, 0.93, 0.51, 0.44],
    text: textOf("jesus-wept"),
  },
  {
    kind: "teaching", id: "the-kingdom-that-will-never-fall", title: "The Kingdom That Will Never Fall", level: "All levels",
    subtitle: "Understanding Nebuchadnezzar's dream and God's everlasting kingdom.",
    category: "Prophecy and God's Sovereignty",
    blurb: "A remarkable dream reveals the rise and fall of earthly kingdoms. Discover the meaning of the golden head, silver chest, bronze thighs, iron legs, divided feet and the stone that becomes a mountain.",
    refs: [R("Daniel 2:1-49"), R("Daniel 2:20-21"), R("Daniel 2:28"), R("Daniel 2:31-45"), R("Daniel 7:13-14"), R("Daniel 8:20-21"), R("Luke 1:32-33"), R("Hebrews 12:28")],
    speakers: [{ name: "The teacher", role: "AI voice (Gemini)", aiVoice: true }],
    production: { provider: "Google Gemini", model: "gemini-3.8-flash-tts", voice: "Sadaltager", version: 1 },
    audio: "teachings/the-kingdom-that-will-never-fall.mp3", seconds: 296.9, image: "/teachings/the-kingdom-that-will-never-fall.webp", published: "2026-11-30T23:23:00Z",
    notice: "Written for this app and read by an AI voice. It explains and paraphrases Scripture (WEB) without quoting it; the rest is teaching, not Scripture.",
    peaks: [0.89, 0.89, 0.78, 0.89, 0.91, 0.78, 0.63, 0.69, 0.54, 1, 0.62, 0.6, 0.25, 0.4, 0.46, 0.46, 0.85, 0.79, 0.82, 0.73, 0.9, 0.93, 0.78, 0.89, 0.82, 0.79, 0.85, 0.49, 0.71, 0.95, 0.85, 0.62, 0.97, 0.89, 0.7, 0.71, 0.71, 0.86, 0.92, 0.8, 0.75, 0.78, 0.54, 0.77, 0.9, 0.87, 0.86, 0.71, 0.84, 0.72, 0.57, 0.61, 0.8, 0.77, 0.63, 0.71, 0.59, 0.69, 0.67, 0.81],
    text: textOf("the-kingdom-that-will-never-fall"),
  },
  {
    kind: "teaching", id: "sin-at-the-door", title: "Sin Is Crouching at the Door", level: "All levels",
    subtitle: "What God's warning to Cain teaches us about temptation.",
    category: "Sin and Temptation",
    blurb: "Before Cain's anger became an act, God warned him. How temptation begins with a question, how sin grows from a thought, and why God's warning is mercy: deal with it at the door.",
    refs: [R("Genesis 4:1-16"), R("Genesis 3:1-6"), R("Genesis 4:7"), R("James 1:14-15"), R("1 Corinthians 10:13"), R("Romans 6:12-14")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera", version: 3 },
    audio: "teachings/sin-at-the-door.mp3", seconds: 265.9, image: "/teachings/sin-at-the-door.webp", published: "2026-12-01T00:50:00Z",
    notice: "Taught by Robera. It explains and paraphrases Scripture (WEB) without quoting it; the rest is teaching, not Scripture.",
    peaks: [0.77, 0.6, 0.66, 0.64, 0.51, 0.8, 0.41, 0.77, 0.62, 0.58, 0.67, 0.66, 0.69, 0.57, 0.85, 0.25, 0.69, 0.58, 0.67, 0.36, 0.59, 0.45, 0.69, 0.61, 0.39, 0.85, 0.44, 0.33, 0.7, 0.77, 0.47, 0.8, 0.55, 0.56, 0.43, 0.3, 0.96, 0.8, 0.35, 0.75, 0.8, 0.52, 1, 0.87, 0.58, 0.64, 0.59, 0.46, 0.6, 0.63, 0.58, 0.71, 0.66, 0.72, 0.39, 0.63, 0.71, 0.47, 0.5, 0.74],
    text: textOf("sin-at-the-door"),
  },
  {
    kind: "teaching", id: "do-not-awaken-love", title: "Do Not Awaken Love", level: "All levels",
    subtitle: "Why a book about love warns three times to wait, and what Solomon's life teaches about desire.",
    category: "Love and Relationships",
    blurb: "The Song of Solomon warns three times not to awaken love before its time. Solomon had wisdom, wealth and a thousand wives, yet his heart turned from God. On waiting, guarding your heart, and letting wisdom guide desire.",
    refs: [R("Song of Solomon 2:7"), R("1 Kings 11:1-4"), R("Song of Solomon 3:5"), R("Song of Solomon 8:4"), R("1 Kings 3:5-14"), R("Ecclesiastes 1:2"), R("Deuteronomy 17:16-17"), R("Proverbs 4:23"), R("Proverbs 21:19"), R("Ecclesiastes 3:1"), R("1 Corinthians 13:4-7"), R("Song of Solomon 8:6-7"), R("Ecclesiastes 12:13")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/do-not-awaken-love.mp3", seconds: 373, image: "/teachings/do-not-awaken-love.webp", published: "2026-12-01T01:17:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.85, 0.88, 0.84, 0.58, 0.73, 0.61, 0.91, 0.78, 0.84, 0.83, 0.7, 0.73, 0.5, 0.87, 0.66, 0.83, 0.83, 0.74, 0.78, 0.76, 0.62, 0.43, 0.79, 0.54, 0.9, 0.58, 0.25, 0.86, 1, 0.62, 0.83, 0.84, 0.38, 0.74, 0.57, 0.73, 0.63, 0.69, 0.59, 0.97, 0.62, 0.86, 0.59, 0.77, 0.72, 0.54, 0.77, 0.61, 0.54, 0.78, 0.91, 0.67, 0.89, 0.68, 0.71, 0.69, 0.58, 0.51, 0.53, 0.69],
    text: textOf("do-not-awaken-love"),
  },
  {
    kind: "teaching", id: "the-sword-before-the-battle", title: "The Sword Before the Battle", level: "All levels",
    subtitle: "Why we keep falling into the same sin, and how the Word prepares us before temptation comes.",
    category: "Sin and Temptation",
    blurb: "We pray, we promise, and we fall again. From the young man without understanding in Proverbs 7 to Jesus answering “It is written” in the wilderness: why spiritual strength needs daily discipline, and why the sword is taken up before the battle.",
    refs: [R("Psalms 119:9-11"), R("Proverbs 7:1-27"), R("Proverbs 4:23"), R("Ephesians 6:10-17"), R("Matthew 4:1-11"), R("Psalms 1:1-2"), R("James 1:22-25")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/the-sword-before-the-battle.mp3", seconds: 438.3, image: "/teachings/the-sword-before-the-battle.webp", published: "2026-12-01T06:27:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.63, 0.68, 0.25, 0.48, 0.45, 0.69, 0.55, 0.6, 0.55, 0.63, 0.39, 0.63, 0.59, 0.56, 0.54, 0.48, 0.47, 0.5, 0.58, 0.45, 0.41, 0.55, 0.61, 0.46, 0.26, 0.48, 0.33, 0.98, 0.97, 0.65, 0.56, 0.57, 0.53, 0.7, 0.83, 0.49, 0.72, 0.73, 0.57, 0.76, 0.27, 0.35, 0.44, 0.42, 0.38, 0.46, 0.56, 0.43, 0.52, 0.52, 0.39, 0.7, 1, 0.98, 0.67, 0.59, 0.43, 0.87, 0.59, 0.6],
    text: textOf("the-sword-before-the-battle"),
  },
  {
    kind: "teaching", id: "hidden-in-my-heart", title: "Hidden in My Heart", level: "All levels",
    subtitle: "Psalm 119:9–11: keeping our way pure by living, seeking and storing God's word.",
    category: "God's Word",
    blurb: "How can a young man keep his way pure? The psalmist's answer is not only knowing God's word but living it, seeking God with his whole heart, and hiding the word in his heart. Why the heart, and why a lamp is no use if we won't walk by its light.",
    refs: [R("Psalms 119:9-11"), R("Psalms 119:105"), R("Proverbs 4:23")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/hidden-in-my-heart.mp3", seconds: 352.7, image: "/teachings/hidden-in-my-heart.webp", published: "2026-12-01T06:28:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.66, 0.31, 0.35, 0.54, 0.48, 0.4, 0.6, 0.48, 0.76, 0.65, 0.74, 0.47, 0.45, 0.25, 0.37, 0.64, 0.55, 0.52, 0.59, 0.42, 0.5, 0.5, 0.65, 0.6, 0.61, 0.27, 0.27, 0.55, 0.41, 0.47, 0.51, 0.38, 0.44, 0.31, 0.41, 0.43, 0.62, 0.37, 0.62, 0.4, 0.37, 0.54, 0.5, 0.36, 0.44, 0.39, 0.46, 0.58, 0.63, 0.67, 0.45, 0.38, 0.44, 0.68, 1, 0.79, 0.81, 0.72, 0.55, 0.7],
    text: textOf("hidden-in-my-heart"),
  },
  {
    kind: "teaching", id: "the-pleasure-and-the-price", title: "The Pleasure and the Price", level: "All levels",
    subtitle: "Proverbs 7 and the prodigal son: sight, insight, and the road back to the Father.",
    category: "Sin and Temptation",
    blurb: "Sin advertises the pleasure but conceals the price. The young man without understanding in Proverbs 7 and the son who wasted everything in Luke 15: why desire without wisdom leads far from home, and the Father who runs to meet us when we return.",
    refs: [R("Proverbs 7:1-27"), R("Luke 15:11-32"), R("Proverbs 4:5-7"), R("Hebrews 11:24-26")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/the-pleasure-and-the-price.mp3", seconds: 477.4, image: "/teachings/the-pleasure-and-the-price.webp", published: "2026-12-01T16:05:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.89, 0.73, 0.7, 0.68, 0.76, 0.93, 0.8, 0.64, 0.8, 0.64, 0.59, 0.99, 0.7, 0.82, 0.69, 1, 0.64, 0.64, 0.25, 0.55, 0.45, 0.86, 0.56, 0.55, 0.62, 0.58, 0.35, 0.4, 0.5, 0.43, 0.64, 0.55, 0.67, 0.76, 0.94, 0.88, 0.48, 0.59, 0.5, 0.55, 0.47, 0.56, 0.89, 0.75, 0.53, 0.66, 0.82, 0.74, 0.83, 0.8, 0.76, 0.51, 0.5, 0.69, 0.7, 0.8, 0.77, 0.46, 0.65, 0.91],
    text: textOf("the-pleasure-and-the-price"),
  },
];
export const PODCAST_SHOWS: PodcastShow[] = [];
export const PODCAST_EPISODES: PodcastEpisode[] = [];
