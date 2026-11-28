// The character voice registry: one place that says which voice speaks for whom, in which experience, at which
// stage of life — and whether that choice is approved. Shared by Scripture Audio and Bible Cinema.
//
// Rules (enforced by tests/cinema.test.ts):
//  • People voices (the "Hear them" buttons, server/voice.ts) are independent. Entries with `people: true` pin the
//    voice the People page uses today; if that ever changes, the test fails instead of a voice changing silently.
//  • A recurring character's Cinema voice is an explicit variant ("rahab@cinema"), approved separately.
//  • An approved entry never changes voice without a new version.
//  • In one episode, two named characters never share a voice.
// No imports: the page, the server, the tests and the engine all read this file.

export type VoiceStatus = "proposed" | "auditioned" | "approved" | "retired";
export type Experience = "people" | "scripture" | "cinema";

export interface VoiceEntry {
  /** "joshua", "joshua@conquest", "rahab@cinema", "support:captain", "narrator:george" */
  id: string;
  name: string;
  aka?: string[];
  /** the person page this voice belongs to, if any */
  personId?: string;
  provider: "elevenlabs";
  voiceId: string;
  /** the voice's name in the provider's library */
  voiceName: string;
  models: string[];
  language: "en";
  accent?: string;
  age: string;
  /** when in the person's life this voice applies */
  stage?: string;
  traits: string;
  personality?: string;
  range?: string;
  settings?: { stability: number; similarity_boost: number; style?: number; speed?: number };
  experiences: Experience[];
  /** true: mirrors the People page's current voice (server/voice.ts), pinned here so a change is caught */
  people?: boolean;
  /** one line about the character, for the cast pop-up (characters without a People page) */
  bio?: string;
  /** picture for the cast chip: a People portrait id or a cast portrait (public/people/<id>.webp) */
  portrait?: string;
  /** already-recorded performances that use this voice and must not be regenerated */
  references?: string[];
  version: number;
  status: VoiceStatus;
  note?: string;
}

const V4 = ["eleven_v4", "eleven_v3"];

export const CAST: VoiceEntry[] = [
  /* ── narrators ── */
  {
    id: "narrator:george", name: "George (narrator)", provider: "elevenlabs", voiceId: "JBFqnCBsd6RMkjVDRZzb", voiceName: "George",
    models: V4, language: "en", accent: "British", age: "mature", traits: "warm storyteller, low and unhurried",
    range: "reverent → urgent; cinematic delivery, used sparingly in Cinema", settings: { stability: 0.3, similarity_boost: 0.8 },
    experiences: ["scripture", "cinema"], version: 1, status: "approved", note: "Approved for Daniel 3; owner chose him for Cinema (Gate 1).",
  },

  /* ── Joshua 2: approved reference performances (Joshua 2 Cinema Reference Pack) ── */
  {
    id: "rahab@cinema", name: "Rahab", personId: "rahab", provider: "elevenlabs", voiceId: "HBDoL4wkcalemIO0nUAu", voiceName: "Emily E.",
    models: ["eleven_v4"], language: "en", age: "young adult woman", stage: "Jericho (Joshua 2, 6)",
    traits: "low, intimate, steady", personality: "quick-witted under pressure, quiet conviction", range: "whisper → urgent plea",
    experiences: ["cinema"], references: ["stems/01-rahab-opening.mp3", "stems/03-rahab-confession.mp3"], version: 1, status: "approved",
    note: "Owner-approved reference voice. Her People voice is separate and unchanged.",
  },
  {
    id: "support:spy-a", bio: "One of the two men Joshua secretly sent from Shittim to view the land and Jericho (Joshua 2). Scripture does not name him.", portrait: "cast-spy-a", name: "Spy", provider: "elevenlabs", voiceId: "kTSNDDkx34wKsrujmdm1", voiceName: "Jase",
    models: ["eleven_v4"], language: "en", age: "adult man", traits: "grounded, guarded, then solemn", experiences: ["cinema"],
    references: ["stems/02-spy-question.mp3", "stems/04-spy-promise.mp3"], version: 1, status: "approved",
    note: "Owner-approved reference voice (\"Hebrew spy\"). Unnamed in Scripture: stays unnamed.",
  },
  {
    id: "support:spy-b", bio: "The second of Joshua's two spies at Jericho (Joshua 2). Unnamed in Scripture.", portrait: "cast-spy-b", name: "Second spy", provider: "elevenlabs", voiceId: "TX3LPaxmHKxFdv7VOQHJ", voiceName: "Liam",
    models: V4, language: "en", age: "20s", traits: "alert, nervous, earnest", experiences: ["cinema"], version: 1, status: "proposed",
    note: "Audition at Gate 2; must sound clearly different from Jase.",
  },

  /* ── Joshua: People voice pinned; an older conquest-stage voice to evaluate (no paid audition before Gate 2) ── */
  {
    id: "joshua", name: "Joshua", personId: "joshua", provider: "elevenlabs", voiceId: "QngvLQR8bsLR5bzoa6Vv", voiceName: "Michael",
    models: V4, language: "en", age: "man in the prime of life", traits: "calm authority", experiences: ["people"], people: true, version: 1, status: "approved",
  },
  {
    id: "joshua@conquest", name: "Joshua (at the conquest)", personId: "joshua", provider: "elevenlabs", voiceId: "pqHfZKP75CvOlQylNhV4", voiceName: "Bill",
    models: V4, language: "en", age: "60s–80s", stage: "Joshua 1–24 (a \"young man\" 40 years earlier, Exod 33:11)",
    traits: "weathered, few words, steady", settings: { stability: 0.45, similarity_boost: 0.8, speed: 0.94 }, experiences: ["cinema"], version: 1, status: "proposed",
    note: "Compared against his People voice (Michael, steadier and slower) at Gate 2. The People voice is not changed either way.",
  },

  /* ── supporting cast (unnamed roles; never the voice of a named character in the same episode) ── */
  { id: "support:captain", bio: "Leads the men the king of Jericho sent to Rahab's door to find the spies (Joshua 2:3).", portrait: "cast-captain", name: "Captain of the king's messengers", provider: "elevenlabs", voiceId: "iP95p4xoKVk53GoZ742B", voiceName: "Chris", models: V4, language: "en", age: "30s–40s", traits: "hard, loud, impatient", experiences: ["cinema"], version: 1, status: "proposed" },
  { id: "support:informant", bio: "The one who told the king of Jericho that Israelite men had come into the city (Joshua 2:2).", portrait: "cast-informant", name: "Informant", provider: "elevenlabs", voiceId: "cjVigY5qzO86Huf0OWal", voiceName: "Eric", models: V4, language: "en", age: "adult", traits: "hurried, low", experiences: ["cinema"], version: 1, status: "proposed" },
  { id: "support:king-jericho", bio: "The king of Jericho, who sent to Rahab to bring out the spies (Joshua 2:2–3).", portrait: "cast-king-jericho", name: "King of Jericho", provider: "elevenlabs", voiceId: "G17SuINrv2H9FC6nvetn", voiceName: "Christopher", models: V4, language: "en", age: "older", traits: "cold, curt", experiences: ["cinema"], version: 1, status: "proposed" },
];

/* ── Daniel (Bible Cinema, cast 27 Nov 2026 for the owner-approved Daniel production; recastable before later episodes).
   Daniel and Nebuchadnezzar use their People voices, so they sound the same everywhere; young Daniel (chapters 1–4,
   a youth taken captive) has his own variant. ── */
const cine = (id: string, name: string, voiceId: string, voiceName: string, age: string, traits: string, extra: Partial<VoiceEntry> = {}): VoiceEntry =>
  ({ id, name, provider: "elevenlabs", voiceId, voiceName, models: ["eleven_v4"], language: "en", age, traits, experiences: ["cinema"], version: 1, status: "approved", note: "Cast for the owner-approved Daniel production (27 Nov 2026).", ...extra });
CAST.push(
  cine("daniel@youth", "Daniel", "ZaZosYpkIGmSqOwAlfnk", "Seff Echo", "late teens to twenties", "calm, clear, quietly resolute", { personId: "daniel", stage: "Daniel 1–4 (a youth taken to Babylon)", settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-daniel-young" }),
  cine("daniel@old", "Daniel", "PerZoH0r6nxBZXCoIPpv", "Michael Moody", "old man", "wise, steady, reverent", { personId: "daniel", stage: "Daniel 5–12 (in his eighties)", settings: { stability: 0.42, similarity_boost: 0.8, speed: 0.92 }, note: "His People voice, so he sounds the same on his page and in Cinema." }),
  cine("nebuchadnezzar@cinema", "Nebuchadnezzar", "pNInz6obpgDQGcFmaJgB", "Adam", "a king in his prime", "dominant, volatile, later humbled", { personId: "nebuchadnezzar", settings: { stability: 0.32, similarity_boost: 0.8 }, note: "His People voice." }),
  cine("hananiah", "Shadrach", "IKne3meq5aSn9XLyUdCD", "Charlie", "youth", "deep, confident", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-shadrach" , bio: "Hananiah, a young noble of Judah taken to Babylon, renamed Shadrach. With Meshach and Abednego he refused to bow to the golden image (Daniel 1, 3)." }),
  cine("mishael", "Meshach", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "youth", "bright, earnest", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-meshach" , bio: "Mishael, a young noble of Judah renamed Meshach in Babylon; one of the three in the fiery furnace (Daniel 1, 3)." }),
  cine("azariah", "Abednego", "24EI9FmmGvJruwUi7TJM", "Lowy", "youth", "steady, warm", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-abednego" , bio: "Azariah, a young noble of Judah renamed Abednego; “But if not… we will not serve your gods” (Daniel 3:18)." }),
  cine("support:ashpenaz", "Ashpenaz", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "middle-aged", "resonant, cautious", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-ashpenaz" , bio: "Master of Nebuchadnezzar's eunuchs, who chose and renamed the young captives and feared for his head (Daniel 1:3–10)." }),
  cine("support:steward", "Steward", "cjVigY5qzO86Huf0OWal", "Eric", "adult", "smooth, careful", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-steward" , bio: "The steward over Daniel and his friends, who agreed to test them for ten days on vegetables and water (Daniel 1:11–16)." }),
  cine("support:arioch", "Arioch", "iP95p4xoKVk53GoZ742B", "Chris", "adult", "blunt soldier", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-arioch" , bio: "Captain of the king's guard, sent to kill the wise men of Babylon; he brought Daniel before the king (Daniel 2)." }),
  cine("support:chaldean", "Chaldean", "N2lVS1w4EtoT3dr4eOWO", "Callum", "middle-aged", "husky, smooth, sly", { settings: { stability: 0.38, similarity_boost: 0.8 } , portrait: "cast-chaldean" , bio: "Speaks for the Chaldeans — the wise men and astrologers of Babylon's court (Daniel 2, 3)." }),
  cine("support:herald", "The herald", "XALcFq0WF65uNKzmpcZW", "Arthur", "adult", "deep, powerful proclamation", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-herald" , bio: "Proclaimed the king's command to fall down before the golden image (Daniel 3:4–6)." }),
  cine("support:counselor", "Counselor", "G17SuINrv2H9FC6nvetn", "Christopher", "older", "nervous courtier", { settings: { stability: 0.4, similarity_boost: 0.8 } , portrait: "cast-counselor" , bio: "One of Nebuchadnezzar's counselors at the furnace: “True, O king” (Daniel 3:24)." }),
  cine("belshazzar", "Belshazzar", "f5KRUAmxOzuhrrp8V3zv", "Titan", "young king", "proud, then terrified", { settings: { stability: 0.35, similarity_boost: 0.8 } , portrait: "cast-belshazzar" , bio: "King of Babylon who drank from the temple vessels at his great feast; that night he was slain (Daniel 5)." }),
  cine("support:queen", "The queen", "pFZP5JQG7iQjIQuC4Bku", "Lily", "older woman", "composed, commanding", { settings: { stability: 0.42, similarity_boost: 0.8 } , portrait: "cast-queen" , bio: "The queen who remembered Daniel when no one could read the writing on the wall (Daniel 5:10–12)." }),
  cine("darius", "Darius the Mede", "V2bPluzT7MuirpucVAKH", "Frank", "sixty-two", "deep, wise, troubled", { settings: { stability: 0.42, similarity_boost: 0.8 } , portrait: "cast-darius" , bio: "Darius the Mede, about sixty-two, who was tricked into a decree and sealed Daniel in the lions' den (Daniel 6)." }),
  cine("support:heavenly", "Heavenly messenger", "mpVRUgSkq6igdH3U4I5H", "Angel", "ageless", "calm, luminous, grave", { settings: { stability: 0.5, similarity_boost: 0.8 } , portrait: "cast-heavenly" , bio: "The heavenly messenger of Daniel's visions — Gabriel, and the man clothed in linen (Daniel 8–12)." }),
);

/** People voices pinned for the characters Cinema touches (checked against server/voice.ts by the tests). */
export const PEOPLE_PINS: Record<string, string> = {
  joshua: "QngvLQR8bsLR5bzoa6Vv",
  rahab: "kdmDKE6EkgrWrrykO9Qt",
  caleb: "onwK4e9ZLuTAKqWW03F9",
  peter: "onwK4e9ZLuTAKqWW03F9",
};
/** Known People-voice collisions, resolved separately (owner, Gate 1): listed, never auto-fixed. */
export const KNOWN_PEOPLE_COLLISIONS: [string, string][] = [["caleb", "peter"]];

/* ── Hosea (Bible Cinema, 27 Nov 2026): approved with the episodes (owner: "Publish and make all"). Hosea delivers the LORD's
   words (owner's choice: no voice is cast as God); "the people" speak Israel's own words where Scripture quotes them. ── */
CAST.push(
  cine("hosea@cinema", "Hosea", "nPczCjzI2devNBz1zQrb", "Brian", "a man in his forties", "deep, resonant, warm; tender and stern by turns", { personId: "hosea", status: "approved", settings: { stability: 0.42, similarity_boost: 0.8 }, note: "Hosea (27 Nov 2026): carries both the tender oracles (11:8) and the stern ones. Approved by the owner after hearing Hosea 1 (\"Publish and make all\")." }),
  cine("support:israel", "The people", "bIHbv24MWmeRgasZH58o", "Will", "young adult", "easy, light, a little too sure of himself", { status: "approved", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The people of Israel, in the words Hosea quotes them saying (Hosea 6:1–3, 8:2, 10:3, 12:8, 14:2–3).", portrait: "x-author-hosea", note: "Hosea (27 Nov 2026): a light voice for a people whose love is like a morning cloud (6:4). Approved with the owner's \"make all\"; first heard in Hosea 2, never auditioned on its own." }),
);
/* ── Job (Bible Cinema, 27 Nov 2026): in v1 the narrator read the LORD's words; after listening the owner asked for a
   really deep voice for the LORD (v2: Arthur with the mix's divine treatment).
   Satan has his own voice (owner's choice: Callum). Job and the messengers reuse voices approved for Daniel, so no
   audition was needed; approved when the owner published Job 1 after hearing it. ── */
CAST.push(
  // the trailer voice for The Big Picture (book trailers), not the Cinema narrator (owner, 28 Nov 2026: "Someone is not
  // introducing us" — a trailer needs its own big voice)
  cine("narrator:trailer", "Trailer voice", "nPczCjzI2devNBz1zQrb", "Brian", "ageless", "deep, resonant, slow; a movie-trailer voice", { status: "approved", settings: { stability: 0.5, similarity_boost: 0.8, speed: 0.88 }, bio: "Introduces each book in The Big Picture, the app’s book trailers.", note: "Brian, also Hosea in Bible Cinema, slowed for the trailer." }),
  cine("the-lord@cinema", "The LORD", "XALcFq0WF65uNKzmpcZW", "Arthur", "ageless", "deep, majestic, unhurried; with the mix's divine treatment and a heavenly space", { status: "approved", portrait: "cast-the-lord", settings: { stability: 0.5, similarity_boost: 0.8, speed: 0.92 }, bio: "The LORD, before whom God's sons present themselves (Job 1:6–12). Shown only as light; no person is pictured.", note: "Owner's notes on Job 1 v1 (27 Nov 2026): a really deep voice with a tone, as John describes in Revelation. Arthur (also the herald in Daniel) plus the divine treatment." }),
  // Job 2–42 (scripts written 27 Nov 2026; proposed until the owner hears them): voices already on the account, none
  // shared with another speaker in the same episode
  cine("jobs-wife@cinema", "Job’s wife", "pFZP5JQG7iQjIQuC4Bku", "Lily", "a woman in her fifties", "grief turned bitter; worn, sharp, aching", { personId: "jobs-wife", status: "approved", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Job’s wife, who told him to renounce God and die (Job 2:9)." }),
  cine("support:eliphaz", "Eliphaz the Temanite", "pqHfZKP75CvOlQylNhV4", "Bill", "old", "the eldest friend; measured, courteous, then cold", { status: "proposed", portrait: "cast-eliphaz", settings: { stability: 0.42, similarity_boost: 0.8 }, bio: "The first of Job’s three friends to speak, from Teman (Job 2:11, 4–5, 15, 22)." }),
  cine("support:bildad", "Bildad the Shuhite", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "middle-aged", "blunt, traditional, impatient", { status: "proposed", portrait: "cast-bildad", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Job’s friend from Shuah, who appeals to the wisdom of the fathers (Job 8, 18, 25)." }),
  cine("support:zophar", "Zophar the Naamathite", "pNInz6obpgDQGcFmaJgB", "Adam", "middle-aged", "harsh, forceful, quick to rebuke", { status: "proposed", portrait: "cast-zophar", settings: { stability: 0.36, similarity_boost: 0.8 }, bio: "The bluntest of Job’s three friends, from Naamah (Job 11, 20)." }),
  cine("support:elihu", "Elihu", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young man", "eager, earnest, full of words", { status: "proposed", portrait: "cast-elihu", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "Elihu son of Barachel the Buzite, the young man who waited to speak (Job 32–37)." }),
  cine("job@cinema", "Job", "V2bPluzT7MuirpucVAKH", "Frank", "a man in his sixties", "deep, steady, God-fearing; grief held with dignity", { personId: "job", status: "approved", settings: { stability: 0.42, similarity_boost: 0.8 }, bio: "Job of Uz, blameless and upright, the greatest man of the east (Job 1:1–3).", note: "Job (27 Nov 2026): Frank, also Darius in Daniel." }),
  cine("support:satan", "Satan", "N2lVS1w4EtoT3dr4eOWO", "Callum", "ageless", "cool, quiet, probing; never a monster voice", { portrait: "cast-satan", status: "approved", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The accuser who came among God's sons before the LORD (Job 1:6–12).", note: "Owner's choice in chat (27 Nov 2026): his own voice, Callum (also the Chaldean in Daniel)." }),
  cine("support:messenger-1", "First messenger", "iP95p4xoKVk53GoZ742B", "Chris", "adult", "breathless herdsman", { portrait: "cast-job-messenger-1", status: "approved", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The servant who escaped the Sabeans' raid on the oxen and donkeys (Job 1:14–15)." }),
  cine("support:messenger-2", "Second messenger", "cjVigY5qzO86Huf0OWal", "Eric", "adult", "panicked shepherd", { portrait: "cast-job-messenger-2", status: "approved", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The servant who escaped the fire that fell on the sheep (Job 1:16)." }),
  cine("support:messenger-3", "Third messenger", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "middle-aged", "desperate camel driver", { portrait: "cast-job-messenger-3", status: "approved", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The servant who escaped the Chaldeans' raid on the camels (Job 1:17)." }),
  cine("support:messenger-4", "Fourth messenger", "G17SuINrv2H9FC6nvetn", "Christopher", "older", "broken household servant", { portrait: "cast-job-messenger-4", status: "approved", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The servant who escaped when the house fell on Job's sons and daughters (Job 1:18–19)." }),
);
const BY_ID = new Map(CAST.map((c) => [c.id, c]));
export const voiceEntry = (id: string) => BY_ID.get(id);

/** the cast chip picture for a registry id (cast portrait, else the person's People portrait) */
export const portraitOf = (id: string): string | undefined => { const e = voiceEntry(id); const p = e?.portrait ?? e?.personId; return p ? `/people/thumb/${p}.webp` : undefined; };
