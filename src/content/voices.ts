import storyRecordings from "./person-story-recordings.json";

// Which kind of voice tells each person's story in the first person: gender, and age at the time they are best known.
// The server maps each kind to a narrator (see server/voice.ts). "m-deep" is for imposing figures (Goliath, Nimrod).
export type VoiceKind = "m-young" | "m-mid" | "m-old" | "m-deep" | "f-young" | "f-mid" | "f-old";

const K: Record<VoiceKind, string> = {
  "m-young": "abel samson john-baptist ishmael naphtali asher zebulun benjamin manasseh ephraim amnon absalom adonijah gideon andrew james philip nathanael thaddaeus",
  "m-mid": "adam cain joseph joshua david elijah jonah matthew peter paul saul solomon lazarus reuben simeon levi judah dan gad issachar esau boaz elisha thomas simon-zealot judas",
  "m-old": "noah abraham jacob moses daniel balaam isaiah isaac job aaron samuel john",
  "m-deep": "goliath nimrod nebuchadnezzar",
  "f-young": "esther mary hagar rachel bilhah zilpah michal abigail eglah bathsheba tamar dinah asenath rahab ruth",
  "f-mid": "eve mary-magdalene jobs-wife deborah martha keturah rebekah leah ahinoam maacah haggith abital zipporah hannah",
  "f-old": "miriam sarah naomi",
};
const BY_ID = new Map<string, VoiceKind>();
for (const [kind, ids] of Object.entries(K) as [VoiceKind, string][]) for (const id of ids.split(" ")) BY_ID.set(id, kind);

export const voiceKind = (id: string): VoiceKind => BY_ID.get(id) ?? "m-mid";

/** A person's place in their voice group, so the server can give neighbours in the group different voices.
 *  "david~m-young" is David at a younger age (see SCENE_AGE): a voice from that age group instead of his usual one. */
export function voiceSlot(spec: string): { kind: VoiceKind; index: number } {
  const [id, at] = spec.split("~");
  if (at && at in K) { const kind = at as VoiceKind; return { kind, index: [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) }; }
  const kind = voiceKind(id);
  const list = K[kind].split(" ");
  const i = list.indexOf(id);
  return { kind, index: i < 0 ? [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) : i };
}

/* ── what each person's voice button says (shared by the pages and scripts/voices-pregen.ts, so a clip made ahead of
   time is exactly the one the page asks for) ── */
/** the people featured on the home page, one a day in this order */
export const PEOPLE_OF_THE_DAY = ["ruth", "abraham", "david", "mary-magdalene", "moses", "peter", "esther", "paul", "hannah", "joseph", "deborah", "john-baptist", "martha", "elijah"];
/** the person of the day for a day number (days since 1970, UTC) */
export const personOfDayId = (day = Math.floor(Date.now() / 864e5)) => PEOPLE_OF_THE_DAY[day % PEOPLE_OF_THE_DAY.length];
/** a person's story as it is spoken */
export const storyScript = (story: string) => story.replace(/LORD/g, "Lord");
const recordings: Record<string, { seconds: number; peaks: number[] } | undefined> = storyRecordings;
/** Use verified recordings when available, with live narration for stories awaiting a recording. */
export function personStorySource(person: { id: string; story: string }) {
  const key = `person-story-${person.id}`;
  const recording = recordings[key];
  return recording
    ? { recording: { src: `/plan-audio/${key}.mp3?v=${recording.seconds}`, ...recording } }
    : { script: () => storyScript(person.story) };
}
/** who is speaking, for the voice director */
export const personaOf = (c: { name: string; title: string }) => `${c.name}, ${c.title}`;
/** The words a person says in a passage: only what is inside the quotation marks (the lines with the evidence phrase
 *  first), not the narration around them. Falls back to the verses themselves. */
export function speechOf(verses: { text: string }[], evidence: string): string {
  const all = verses.map((v) => v.text).join(" ");
  const quotes = [...all.matchAll(/“([^”]+)”/g)].map((m) => m[1].replace(/[‘’]/g, "’").trim()).filter(Boolean);
  if (!quotes.length) return all;
  const ev = evidence.toLowerCase().replace(/[’']/g, "");
  const hit = quotes.filter((q) => q.toLowerCase().replace(/[’']/g, "").includes(ev.slice(0, 24)));
  return (hit.length ? hit : quotes).join(" … ");
}
/** Speeches given at a different age from the one a person is best known at, so the voice fits the moment: David is a
 *  youth when he faces Goliath, Joseph seventeen when he tells his dreams, Samuel a boy when he answers "Speak". */
// [person, first verse of the speech as "BOOK ch:v", the age group for that scene]
const SCENE_AGE: [string, string, VoiceKind][] = [
  ["david", "1SA 17:45", "m-young"],
  ["joseph", "GEN 37:6", "m-young"],
  ["isaac", "GEN 22:7", "m-young"],
  ["samuel", "1SA 3:10", "m-young"],
  ["solomon", "1KI 3:6", "m-young"],
  ["saul", "1SA 9:21", "m-young"],
  ["esau", "GEN 25:30", "m-young"],
  ["reuben", "GEN 37:21", "m-young"],
  ["simeon", "GEN 34:31", "m-young"],
  ["levi", "GEN 34:31", "m-young"],
  ["elisha", "2KI 2:9", "m-young"],
  ["john", "LUK 9:54", "m-young"],
  ["john", "JHN 13:25", "m-young"],
  ["jacob", "GEN 28:16", "m-mid"],
  ["rebekah", "GEN 24:18", "f-young"],
  ["rebekah", "GEN 24:58", "f-young"],
  ["leah", "GEN 29:35", "f-young"],
  ["hannah", "1SA 1:11", "f-young"],
  ["nebuchadnezzar", "DAN 4:37", "m-old"], // restored after seven years in the fields, older and humbled
];
type At = { book: string; ch: number; v1?: number };
const sceneKey = (id: string, ref: At) => `${id}|${ref.book} ${ref.ch}:${ref.v1 ?? ""}`;
const SCENES = new Map(SCENE_AGE.map(([id, at, kind]) => [`${id}|${at}`, kind]));
/** the voice role for a person speaking in a passage: their usual voice, or the one for their age in that scene */
export function saysRole(id: string, ref: At): `person:${string}` {
  const at = SCENES.get(sceneKey(id, ref));
  return at && at !== voiceKind(id) ? `person:${id}~${at}` : `person:${id}`;
}
/** a person saying their own words: the text spoken and the scene the director reads */
export const saysScript = (verses: { text: string }[], evidence: string) => ({ words: speechOf(verses, evidence).replace(/LORD/g, "Lord"), scene: verses.map((v) => v.text).join(" ") });
