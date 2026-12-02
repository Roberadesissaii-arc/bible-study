// A first, local screen for what people ask the app to paint or read aloud (audit F13). It runs BEFORE any paid request.
// It is deliberately narrow so Scripture itself is never refused: the Bible speaks of nakedness, blood, war and death,
// and those words pass. It refuses what this app never needs: explicit sexual content, slurs, personal contact details
// (links, e-mail addresses, phone numbers), and brand or real-person likeness requests for pictures.
// It is not a full moderation system: xAI and the voice providers apply their own policies too, people can report
// anything (POST /api/media/report) and the owner can take it down (scripts/media-takedown.mts). A paid moderation
// API is an owner decision (docs/release/RELEASE_STATUS.md).

export type ScreenResult = { ok: true } | { ok: false; reason: "explicit" | "slur" | "contact_details" | "likeness" };

const EXPLICIT = /\b(porn\w*|nsfw|xxx|erotic\w*|sex(ual)?ly explicit|sex act\w*|intercourse|orgasm\w*|genital\w*|penis|vagina|nipples?|topless|lingerie|fetish\w*|hentai|onlyfans|strip ?club|masturbat\w*)\b/i;
// a short list of slurs that never occur in the World English Bible (kept generic on purpose)
const SLURS = /\b(n[i1]gg(er|a)s?|f[a@]gg?ots?|retards?|k[i1]kes?|sp[i1]cs?|ch[i1]nks?|tr[a@]nn(y|ies))\b/i;
const CONTACT = /(https?:\/\/|www\.)\S+|\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b|(\+?\d[\d\s().-]{8,}\d)/i;
const LIKENESS = /\b(photo(graph)?|photorealistic|selfie|portrait) of (the )?(president|prime minister|celebrity|pope|king charles|elon|trump|biden|obama|taylor swift)\b|\b(logo|trademark|brand name)\b/i;

export function screen(text: string, kind: "picture" | "voice"): ScreenResult {
  const t = text.normalize("NFKC");
  if (EXPLICIT.test(t)) return { ok: false, reason: "explicit" };
  if (SLURS.test(t)) return { ok: false, reason: "slur" };
  if (CONTACT.test(t)) return { ok: false, reason: "contact_details" };
  if (kind === "picture" && LIKENESS.test(t)) return { ok: false, reason: "likeness" };
  return { ok: true };
}
