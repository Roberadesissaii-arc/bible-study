// Which kind of voice tells each person's story in the first person: gender, and age at the time they are best known.
// The server maps each kind to a narrator (see server/voice.ts). "m-deep" is for imposing figures (Goliath, Nimrod).
export type VoiceKind = "m-young" | "m-mid" | "m-old" | "m-deep" | "f-young" | "f-mid" | "f-old";

const K: Record<VoiceKind, string> = {
  "m-young": "abel samson john-baptist ishmael naphtali asher zebulun benjamin manasseh ephraim amnon absalom adonijah gideon andrew james philip nathanael thaddaeus",
  "m-mid": "adam cain joseph joshua david elijah jonah matthew peter paul saul solomon lazarus reuben simeon levi judah dan gad issachar esau boaz elisha thomas simon-zealot judas",
  "m-old": "noah abraham jacob moses daniel balaam isaiah isaac job aaron samuel john",
  "m-deep": "goliath nimrod",
  "f-young": "esther mary hagar rachel bilhah zilpah michal abigail eglah bathsheba tamar dinah asenath rahab ruth",
  "f-mid": "eve mary-magdalene jobs-wife deborah martha keturah rebekah leah ahinoam maacah haggith abital zipporah hannah",
  "f-old": "miriam sarah naomi",
};
const BY_ID = new Map<string, VoiceKind>();
for (const [kind, ids] of Object.entries(K) as [VoiceKind, string][]) for (const id of ids.split(" ")) BY_ID.set(id, kind);

export const voiceKind = (id: string): VoiceKind => BY_ID.get(id) ?? "m-mid";

/** A person's place in their voice group, so the server can give neighbours in the group different voices. */
export function voiceSlot(id: string): { kind: VoiceKind; index: number } {
  const kind = voiceKind(id);
  const list = K[kind].split(" ");
  const i = list.indexOf(id);
  return { kind, index: i < 0 ? [...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) : i };
}
