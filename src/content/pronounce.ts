// The pronunciation registry: how names and places are said, the same in Scripture Audio, People and Bible Cinema.
// The written text is never changed — Scripture is validated before any respelling, and the respelling is applied
// only to the text sent to the voice (and only for models that don't take the ElevenLabs dictionary).
// `verified`: heard and confirmed by the owner. Until then a spelling is a proposal.
// No imports: the page, the server, the tests and the engine all read this file.

export interface Pronunciation {
  term: string;
  /** what the voice is sent instead (alias), chosen to steer English text-to-speech */
  say: string;
  /** reader-friendly guide shown in reviews */
  guide: string;
  ipa?: string;
  verified: boolean;
  note?: string;
}

export const PRONOUNCE: Pronunciation[] = [
  { term: "Shittim", say: "Shih-teem", guide: "shih-TEEM", ipa: "ʃɪˈtiːm", verified: false, note: "Owner choice (Gate 1); confirm by listening at Gate 2." },
  { term: "Rahab", say: "Ray-hab", guide: "RAY-hab", ipa: "ˈreɪhæb", verified: false },
  { term: "Jericho", say: "Jericho", guide: "JEHR-ih-koh", verified: false },
  { term: "Sihon", say: "Sigh-hon", guide: "SY-hon", ipa: "ˈsaɪhɒn", verified: false },
  { term: "Og", say: "Ohg", guide: "OHG", verified: false },
  { term: "Amorites", say: "Amorites", guide: "AM-uh-ryts", verified: false },
  { term: "Nun", say: "Noon", guide: "NOON (Joshua's father)", verified: false, note: "Only as \"son of Nun\"." },
  { term: "Nebuchadnezzar", say: "Nebuchadnezzar", guide: "neb-yoo-kud-NEZ-er", verified: false },
  { term: "Hananiah", say: "Hana-nye-ah", guide: "han-uh-NYE-uh", verified: false },
  { term: "Mishael", say: "Mee-shy-el", guide: "MISH-ay-el", verified: false },
  { term: "Azariah", say: "Azza-rye-ah", guide: "az-uh-RYE-uh", verified: false },
  { term: "Mephibosheth", say: "Meh-fib-o-sheth", guide: "meh-FIB-oh-sheth", verified: false },
  { term: "Melchizedek", say: "Mel-kiz-eh-dek", guide: "mel-KIZ-eh-dek", verified: false },
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The text as sent to the voice: registry terms respelled, [tags] untouched. "Nun" only after "son of". */
export function forVoice(text: string, list: Pronunciation[] = PRONOUNCE): string {
  let out = text;
  for (const p of list) {
    if (p.say === p.term) continue;
    const re = p.term === "Nun" ? /(son of )Nun\b/g : new RegExp(`\\b${esc(p.term)}\\b`, "g");
    out = out.replace(re, (_m, pre?: string) => (typeof pre === "string" ? pre : "") + p.say);
  }
  return out;
}
/** registry terms used in a text (for review sheets and transcript checks) */
export const termsIn = (text: string, list: Pronunciation[] = PRONOUNCE) => list.filter((p) => new RegExp(`\\b${esc(p.term)}\\b`).test(text));
