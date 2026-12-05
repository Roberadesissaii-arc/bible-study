// Teachings and podcasts for the Study Plans page (Plans · Teachings · Podcasts).
// Only list a teaching whose recording exists in Storage (teachings/<id>.mp3, made by scripts/teaching-make.mts from
// its text in teachings-text.json) and which the owner asked for. A teaching is authored, not Scripture: its notice
// says so, the voice is labelled as AI, and every quotation in its text is the WEB word for word (tests check it).
// Podcasts: still none.
import type { Ref } from "@/lib/refs";
import { R } from "@/lib/refs";
import TEXT from "./teachings-text.json";
import { HELD_TEACHINGS } from "./media-holds";
import { TEACHING_OPENS } from "./teaching-schedule";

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

const ALL_TEACHINGS: Teaching[] = [
  {
    kind: "teaching", id: "do-not-be-afraid", title: "Do Not Be Afraid", level: "All levels",
    blurb: "Why God's people are told not to fear: not because nothing bad will happen, but because he is with them, and has called them by name.",
    refs: [R("Isaiah 43:1-3"), R("Isaiah 41:8-10")], speakers: [TEACHER],
    audio: "teachings/do-not-be-afraid.mp3", seconds: 239.9, image: "/teachings/do-not-be-afraid.webp", published: "2026-11-30T20:58:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.92, 0.64, 0.88, 0.69, 0.86, 0.82, 0.86, 0.93, 0.68, 0.87, 0.91, 0.78, 0.72, 0.85, 0.83, 0.77, 0.74, 0.57, 0.57, 0.67, 0.84, 0.69, 0.76, 0.93, 0.88, 1, 0.96, 0.89, 0.96, 0.84, 0.88, 0.92, 0.95, 0.64, 0.7, 0.71, 0.74, 0.74, 0.68, 0.81, 0.89, 0.93, 0.88, 0.83, 0.73, 0.62, 0.75, 0.91, 0.75, 0.95, 0.89, 0.69, 0.95, 0.81, 0.79, 0.62, 0.88, 0.89, 0.41, 0.25],
    text: textOf("do-not-be-afraid"),
  },
  {
    kind: "teaching", id: "sure-of-what-we-cannot-see", title: "Sure of What We Cannot See", level: "All levels", planId: "hebrews-11",
    blurb: "What faith is, from Hebrews 11: trust in the one who calls, a faith that can wait, and eyes on the city whose builder and maker is God.",
    refs: [R("Hebrews 11:1-16"), R("Hebrews 12:1-2")], speakers: [TEACHER],
    audio: "teachings/sure-of-what-we-cannot-see.mp3", seconds: 242.7, image: "/teachings/sure-of-what-we-cannot-see.webp", published: "2026-11-30T21:02:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.86, 0.67, 0.74, 0.86, 0.76, 0.67, 0.63, 0.74, 0.68, 0.71, 0.74, 0.73, 0.75, 0.73, 0.92, 0.86, 0.82, 0.72, 0.96, 0.84, 0.87, 0.92, 0.79, 0.76, 0.81, 0.82, 0.81, 0.65, 0.74, 0.78, 0.78, 0.7, 0.83, 0.9, 0.75, 0.86, 0.84, 0.71, 0.84, 0.88, 0.88, 0.82, 0.78, 0.76, 0.85, 0.76, 0.85, 0.63, 0.63, 1, 0.68, 0.93, 0.66, 0.79, 0.75, 0.88, 0.88, 0.88, 0.42, 0.25],
    text: textOf("sure-of-what-we-cannot-see"),
  },
  {
    kind: "teaching", id: "the-lord-is-my-shepherd", title: "The LORD Is My Shepherd", level: "All levels",
    blurb: "Psalm 23 line by line: rest beside still waters, a shepherd who walks with us through the darkest valley, and goodness that follows us home.",
    refs: [R("Psalms 23:1-6")], speakers: [TEACHER],
    audio: "teachings/the-lord-is-my-shepherd.mp3", seconds: 201, image: "/teachings/the-lord-is-my-shepherd.webp", published: "2026-11-30T22:49:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.91, 0.6, 0.73, 0.72, 0.79, 0.66, 0.93, 0.64, 0.81, 0.78, 0.74, 0.63, 0.89, 0.82, 0.73, 0.85, 0.57, 0.87, 0.77, 0.68, 0.71, 0.92, 0.97, 0.71, 0.73, 1, 0.77, 0.74, 0.87, 0.69, 0.89, 0.7, 0.68, 0.65, 0.81, 0.88, 0.76, 0.88, 0.8, 0.72, 0.78, 0.7, 0.88, 0.7, 0.92, 0.78, 0.79, 0.88, 0.65, 0.86, 0.78, 0.72, 0.53, 0.58, 0.66, 0.7, 0.84, 0.75, 0.44, 0.25],
    text: textOf("the-lord-is-my-shepherd"),
  },
  {
    kind: "teaching", id: "while-he-was-still-far-off", title: "While He Was Still Far Off", level: "All levels",
    blurb: "The lost son of Luke 15: a far country, a turning point, a father who runs to meet him, and an older brother outside the feast.",
    refs: [R("Luke 15:11-32")], speakers: [TEACHER],
    audio: "teachings/while-he-was-still-far-off.mp3", seconds: 205.1, image: "/teachings/while-he-was-still-far-off.webp", published: "2026-11-30T22:53:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.96, 0.62, 0.72, 0.72, 0.61, 0.81, 0.79, 0.75, 0.89, 0.82, 0.79, 0.82, 0.78, 0.86, 0.74, 0.77, 0.81, 0.94, 0.91, 0.61, 0.72, 0.65, 0.66, 0.74, 0.83, 0.91, 0.65, 0.68, 0.79, 0.79, 0.81, 0.75, 0.75, 0.85, 1, 0.71, 0.73, 0.87, 0.87, 0.9, 0.73, 0.82, 0.7, 0.95, 0.83, 0.74, 0.73, 0.91, 0.66, 0.93, 0.72, 0.51, 0.77, 0.7, 0.81, 0.74, 0.81, 0.62, 0.43, 0.25],
    text: textOf("while-he-was-still-far-off"),
  },
  {
    kind: "teaching", id: "jesus-wept", title: "Jesus Wept", level: "All levels",
    blurb: "At the grave of his friend Lazarus: a God who waits, weeps with the grieving, and calls the dead by name. “I am the resurrection and the life.”",
    refs: [R("John 11:17-44")], speakers: [{ name: "The teacher", role: "AI voice (Gemini)", aiVoice: true }],
    audio: "teachings/jesus-wept.mp3", seconds: 234.4, image: "/teachings/jesus-wept.webp", published: "2026-11-30T23:04:00Z",
    notice: "Written for this app and read by an AI voice. Scripture is quoted word for word (WEB); the rest is teaching, not Scripture.",
    peaks: [0.69, 0.59, 0.68, 0.65, 0.67, 0.55, 0.72, 0.61, 0.77, 0.49, 0.58, 0.65, 0.65, 0.46, 0.86, 0.48, 0.55, 0.41, 0.61, 0.37, 0.73, 0.65, 0.76, 0.35, 0.28, 0.4, 0.26, 0.3, 0.26, 0.66, 0.64, 0.37, 0.47, 0.34, 0.34, 0.49, 0.56, 0.81, 0.66, 0.72, 0.76, 0.75, 0.76, 0.71, 0.61, 0.5, 0.61, 0.56, 0.59, 0.63, 0.55, 0.67, 0.71, 0.92, 1, 0.86, 0.43, 0.44, 0.35, 0.25],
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
    audio: "teachings/the-kingdom-that-will-never-fall.mp3", seconds: 304.4, image: "/teachings/the-kingdom-that-will-never-fall.webp", published: "2026-11-30T23:23:00Z",
    notice: "Written for this app and read by an AI voice. It explains and paraphrases Scripture (WEB) without quoting it; the rest is teaching, not Scripture.",
    peaks: [0.93, 0.89, 0.77, 0.86, 0.86, 0.76, 0.58, 0.7, 0.55, 0.97, 0.66, 0.56, 0.32, 0.56, 0.49, 0.55, 0.88, 0.86, 0.78, 0.92, 0.81, 0.91, 0.8, 0.9, 0.87, 0.74, 0.7, 0.65, 0.92, 0.88, 0.69, 0.89, 0.93, 0.78, 0.69, 0.73, 0.77, 1, 0.8, 0.75, 0.8, 0.53, 0.83, 0.81, 0.9, 0.86, 0.7, 0.8, 0.66, 0.56, 0.71, 0.82, 0.72, 0.65, 0.64, 0.73, 0.73, 0.86, 0.47, 0.25],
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
    audio: "teachings/sin-at-the-door.mp3", seconds: 273.4, image: "/teachings/sin-at-the-door.webp", published: "2026-12-01T00:50:00Z",
    notice: "Taught by Robera. It explains and paraphrases Scripture (WEB) without quoting it; the rest is teaching, not Scripture.",
    peaks: [0.91, 0.76, 0.77, 0.8, 0.82, 0.72, 0.7, 0.87, 0.73, 0.74, 0.83, 0.86, 0.76, 0.71, 0.92, 0.72, 0.7, 0.66, 0.78, 0.63, 0.72, 0.73, 0.85, 0.72, 0.9, 0.72, 0.5, 0.76, 0.89, 0.7, 0.91, 0.71, 0.6, 0.75, 0.52, 1, 0.89, 0.56, 0.87, 0.93, 0.79, 0.94, 0.94, 0.83, 0.6, 0.76, 0.7, 0.77, 0.78, 0.63, 0.97, 0.9, 0.63, 0.72, 0.72, 0.73, 0.75, 0.89, 0.45, 0.25],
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
    audio: "teachings/do-not-awaken-love.mp3", seconds: 380.7, image: "/teachings/do-not-awaken-love.webp", published: "2026-12-01T01:17:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.95, 0.87, 0.84, 0.75, 0.73, 0.78, 0.9, 0.82, 0.9, 0.69, 0.75, 0.84, 0.79, 0.73, 0.65, 0.91, 0.87, 0.66, 0.88, 0.75, 0.74, 0.7, 0.72, 0.84, 0.8, 0.65, 0.69, 1, 0.69, 0.89, 0.82, 0.73, 0.77, 0.75, 0.83, 0.69, 0.72, 0.79, 0.9, 0.79, 0.85, 0.74, 0.79, 0.83, 0.59, 0.89, 0.74, 0.68, 0.83, 0.91, 0.84, 0.84, 0.77, 0.79, 0.76, 0.68, 0.77, 0.61, 0.71, 0.25],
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
    audio: "teachings/the-sword-before-the-battle.mp3", seconds: 446, image: "/teachings/the-sword-before-the-battle.webp", published: "2026-12-01T06:27:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.74, 0.75, 0.4, 0.65, 0.54, 0.78, 0.68, 0.68, 0.63, 0.7, 0.56, 0.67, 0.71, 0.59, 0.63, 0.59, 0.55, 0.74, 0.59, 0.59, 0.5, 0.68, 0.66, 0.52, 0.5, 0.59, 0.69, 0.99, 0.87, 0.74, 0.66, 0.56, 0.52, 0.96, 0.64, 0.72, 0.73, 0.67, 0.81, 0.45, 0.39, 0.49, 0.53, 0.51, 0.52, 0.63, 0.55, 0.57, 0.62, 0.52, 0.72, 0.98, 1, 0.7, 0.65, 0.52, 0.87, 0.64, 0.66, 0.25],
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
    audio: "teachings/hidden-in-my-heart.mp3", seconds: 360.4, image: "/teachings/hidden-in-my-heart.webp", published: "2026-12-01T06:28:00Z",
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.79, 0.44, 0.55, 0.75, 0.6, 0.61, 0.75, 0.76, 0.79, 0.68, 0.88, 0.59, 0.49, 0.43, 0.69, 0.69, 0.58, 0.82, 0.54, 0.59, 0.61, 0.68, 0.81, 0.71, 0.54, 0.46, 0.46, 0.67, 0.58, 0.62, 0.5, 0.65, 0.43, 0.51, 0.7, 0.56, 0.73, 0.71, 0.57, 0.55, 0.57, 0.71, 0.52, 0.59, 0.56, 0.63, 0.74, 0.72, 0.8, 0.58, 0.52, 0.64, 0.88, 1, 0.84, 0.96, 0.79, 0.58, 0.73, 0.25],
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
    audio: "teachings/the-pleasure-and-the-price.mp3", seconds: 485.1, image: "/teachings/the-pleasure-and-the-price.webp", published: TEACHING_OPENS["the-pleasure-and-the-price"],
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.92, 0.76, 0.73, 0.72, 0.86, 0.81, 0.82, 0.73, 0.77, 0.64, 0.79, 0.92, 0.64, 0.85, 0.88, 0.8, 0.68, 0.56, 0.4, 0.5, 0.67, 0.66, 0.58, 0.62, 0.67, 0.48, 0.46, 0.54, 0.47, 0.55, 0.76, 0.62, 0.68, 0.94, 1, 0.73, 0.54, 0.54, 0.66, 0.52, 0.65, 0.78, 0.95, 0.49, 0.7, 0.77, 0.84, 0.91, 0.7, 0.91, 0.53, 0.61, 0.68, 0.65, 0.96, 0.83, 0.42, 0.75, 0.94, 0.25],
    text: textOf("the-pleasure-and-the-price"),
  },
  {
    kind: "teaching", id: "while-it-is-still-day", title: "While It Is Still Day", level: "All levels",
    subtitle: "Ecclesiastes 12:1: remember your Creator now, and return to God before the darkness comes.",
    category: "Repentance",
    blurb: "Our time is limited, yet we keep putting repentance off until later. From “Remember also your Creator in the days of your youth” to Jesus' call to walk while you have the light: why God's patience is an invitation, not permission, and why today is the day to return.",
    refs: [R("Ecclesiastes 12:1-7"), R("James 4:14"), R("John 12:35-36"), R("Matthew 24:37-39"), R("2 Peter 3:9"), R("Isaiah 55:6-7"), R("Luke 15:17-24"), R("Hebrews 3:15"), R("2 Corinthians 6:2")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/while-it-is-still-day.mp3", seconds: 414.3, image: "/teachings/while-it-is-still-day.webp", published: TEACHING_OPENS["while-it-is-still-day"],
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.73, 0.63, 0.7, 0.76, 0.65, 0.6, 0.67, 0.54, 0.72, 0.52, 0.54, 0.56, 0.82, 0.71, 0.67, 0.53, 0.8, 1, 0.69, 0.61, 0.45, 0.44, 0.39, 0.41, 0.43, 0.84, 0.59, 0.57, 0.46, 0.51, 0.43, 0.59, 0.41, 0.53, 0.47, 0.62, 0.52, 0.41, 0.42, 0.5, 0.54, 0.52, 0.58, 0.62, 0.45, 0.31, 0.44, 0.58, 0.97, 0.81, 0.88, 0.67, 0.45, 0.49, 0.62, 0.32, 0.39, 0.36, 0.54, 0.25],
    text: textOf("while-it-is-still-day"),
  },
  {
    kind: "teaching", id: "chasing-the-wind", title: "Chasing the Wind", level: "All levels",
    subtitle: "Ecclesiastes 1:2: why a king who had everything called it vanity, and the peace the world cannot give.",
    category: "Wisdom",
    blurb: "Solomon had wisdom, wealth and whatever his eyes desired, and he called it all vanity, a chasing after wind. Why must we chase the same things to learn the same lesson? On the vapor of earthly life, the peace Christ gives that the world cannot, and seeking first the Kingdom.",
    refs: [R("Ecclesiastes 1:2"), R("Ecclesiastes 2:1-11"), R("1 Kings 3:5-13"), R("1 Kings 11:3"), R("Ecclesiastes 5:10"), R("John 14:27"), R("Philippians 4:7"), R("Revelation 3:17-20"), R("Matthew 6:33"), R("2 Timothy 4:7"), R("Psalms 27:4"), R("Ecclesiastes 12:13")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/chasing-the-wind.mp3", seconds: 574.6, image: "/teachings/chasing-the-wind.webp", published: TEACHING_OPENS["chasing-the-wind"],
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.78, 0.63, 0.65, 0.7, 0.76, 0.62, 0.54, 0.79, 0.66, 0.68, 0.73, 0.73, 0.76, 0.76, 0.83, 0.41, 0.32, 0.44, 0.31, 0.43, 0.43, 0.25, 0.48, 0.45, 0.45, 0.7, 0.6, 0.49, 0.58, 0.5, 0.56, 0.43, 0.34, 0.49, 0.39, 0.31, 0.59, 0.68, 0.35, 0.43, 0.27, 0.54, 0.69, 0.51, 0.63, 0.62, 0.45, 0.7, 0.62, 0.74, 0.7, 0.86, 0.43, 0.65, 0.76, 1, 0.58, 0.53, 0.71, 0.27],
    text: textOf("chasing-the-wind"),
  },
  {
    kind: "teaching", id: "what-pleases-the-lord", title: "What Pleases the Lord", level: "All levels",
    subtitle: "From “Is this a sin?” to “Does this honor my Savior?”: surrendering our desires to God.",
    category: "Christian Living",
    blurb: "“How far can I go?” can be the flesh negotiating with the truth. From Paul’s “not all things build up” to David strengthening himself in the LORD at Ziklag and asking before he pursued: why love asks a better question, what is pleasing to the Lord.",
    refs: [R("Ephesians 5:8-10"), R("1 Corinthians 10:23"), R("1 Samuel 30:1-8"), R("Galatians 5:17"), R("2 Corinthians 5:14-15"), R("1 Corinthians 8:13"), R("Psalms 1:1"), R("Proverbs 3:5-6"), R("Isaiah 55:7-9"), R("Jeremiah 29:11"), R("Romans 12:2"), R("John 14:15"), R("Ephesians 2:10")],
    speakers: [{ name: "Robera", role: "Teacher" }],
    production: { provider: "ElevenLabs", model: "eleven_v4", voice: "Robera 2", version: 1 },
    audio: "teachings/what-pleases-the-lord.mp3", seconds: 751.3, image: "/teachings/what-pleases-the-lord.webp", published: TEACHING_OPENS["what-pleases-the-lord"],
    notice: "Taught by Robera. It quotes and paraphrases Scripture (WEB); the rest is teaching, not Scripture.",
    peaks: [0.73, 0.59, 0.7, 0.62, 0.78, 0.62, 0.71, 0.84, 0.89, 0.67, 0.67, 0.66, 0.68, 0.45, 0.47, 0.5, 0.65, 0.41, 0.27, 0.61, 0.34, 0.8, 0.87, 0.44, 0.43, 0.44, 0.89, 0.5, 0.63, 0.56, 0.93, 0.59, 0.43, 0.59, 0.52, 0.43, 0.51, 0.43, 0.55, 0.46, 0.49, 0.48, 0.62, 0.7, 0.86, 0.66, 0.65, 0.57, 0.41, 0.57, 0.62, 0.75, 1, 0.94, 0.25, 0.36, 0.5, 0.47, 0.75, 0.51],
    text: textOf("what-pleases-the-lord"),
  },
];
/** the released teachings: those held back until their rights are confirmed (media-holds.ts) are left out. Scheduled ones
 *  (teaching-schedule.ts) are included; the page and the server check `isTeachingOpen` before playing them. */
export const TEACHINGS: Teaching[] = ALL_TEACHINGS.filter((t) => !HELD_TEACHINGS.has(t.id));
/** The two voices of the Bible Cinema Podcast: AI hosts (the episodes are made as AI audio conversations). */
const HOSTS: Speaker[] = [{ name: "Two AI hosts", role: "AI voices", aiVoice: true }];
export const PODCAST_SHOWS: PodcastShow[] = [
  { id: "bible-cinema-podcast", title: "Bible Cinema Podcast", blurb: "Conversations that explore the history, meaning and truth of Scripture, a chapter at a time.", hosts: HOSTS },
];
export const PODCAST_EPISODES: PodcastEpisode[] = [
  {
    kind: "podcast", showId: "bible-cinema-podcast", episode: 1, id: "daniel-resisted-babylon", title: "How Daniel Resisted Babylonian Reeducation",
    blurb: "Daniel 1: an empire that changed his food, his language and his name, the line Daniel drew before the pressure came, and the God who gave and outlasted Babylon.",
    refs: [R("Daniel 1:1-21"), R("Jeremiah 25:9"), R("Isaiah 39:5-7"), R("Jeremiah 7:1-11"), R("Jeremiah 36:20-26"), R("Deuteronomy 28:47-52"), R("Genesis 11:1-9"), R("Jeremiah 29:4-7"), R("Proverbs 2:6"), R("John 17:15-16"), R("Romans 12:2"), R("1 Peter 2:11-12")],
    speakers: HOSTS,
    audio: "podcasts/daniel-resisted-babylon.mp3", seconds: 1285.8, image: "/chapters/DAN-1.webp", published: "2026-12-05T05:10:00Z",
    notice: "An AI-generated conversation between two AI voices. It quotes Scripture from other translations, not the WEB, and paraphrases it; the rest is discussion, not Scripture.",
    peaks: [0.52, 0.64, 0.75, 0.64, 0.56, 0.56, 0.67, 0.71, 0.56, 0.74, 0.67, 0.5, 0.53, 0.64, 0.65, 0.75, 0.82, 0.72, 0.57, 0.52, 0.78, 0.73, 0.63, 0.68, 0.75, 0.68, 0.85, 1, 0.64, 0.69, 0.65, 0.6, 0.45, 0.47, 0.42, 0.44, 0.5, 0.67, 0.68, 0.53, 0.81, 0.58, 0.69, 0.78, 0.25, 0.49, 0.76, 0.55, 0.75, 0.68, 0.72, 0.5, 0.57, 0.67, 0.72, 0.57, 0.76, 0.62, 0.64, 0.47],
  },
];
