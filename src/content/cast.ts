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
  // The Big Picture, Genesis (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:serpent", "The serpent", "N2lVS1w4EtoT3dr4eOWO", "Callum", "ageless", "soft, sly, persuasive", { portrait: "cast-serpent", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The serpent in the garden (Genesis 3:1–5)." }),
  cine("support:cain", "Cain", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a young man", "cold, defiant", { personId: "cain", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "Adam and Eve’s firstborn, who killed his brother Abel (Genesis 4)." }),
  cine("abraham@trailer", "Abraham", "pqHfZKP75CvOlQylNhV4", "Bill", "an old man", "steady, faithful, tender", { personId: "abraham", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("isaac@trailer", "Isaac", "bIHbv24MWmeRgasZH58o", "Will", "a youth", "young, trusting, uncertain", { personId: "isaac", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("jacob@trailer", "Jacob", "iP95p4xoKVk53GoZ742B", "Chris", "a man in his prime", "driven, desperate, determined", { personId: "jacob", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:brothers", "Joseph’s brothers", "IKne3meq5aSn9XLyUdCD", "Charlie", "young men", "mocking, jealous", { portrait: "cast-brothers", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "The sons of Jacob who sold Joseph into Egypt (Genesis 37)." }),
  cine("joseph@trailer", "Joseph", "cjVigY5qzO86Huf0OWal", "Eric", "a man in his prime", "dignified, tender, forgiving", { personId: "joseph", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, Exodus (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("moses@trailer", "Moses", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a man of eighty", "deep, weathered, commanding, humble before God", { personId: "moses", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("pharaoh@trailer", "Pharaoh", "pNInz6obpgDQGcFmaJgB", "Adam", "a king in his prime", "proud, cold, scornful", { portrait: "cast-pharaoh", status: "proposed", settings: { stability: 0.36, similarity_boost: 0.8 }, bio: "The king of Egypt who would not let Israel go (Exodus 5–14)." }),
  // The Big Picture, Numbers (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:spy-fearful", "A fearful spy", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young man", "shaken, afraid", { portrait: "cast-spy-fearful", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 }, bio: "One of the ten spies who gave a bad report of the land (Numbers 13:31–33)." }),
  cine("caleb@trailer", "Caleb", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a man of forty", "bold, steady, full of faith", { personId: "caleb", portrait: "cast-caleb", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:donkey", "Balaam’s donkey", "XrExE9yKIg1WjnnlVkGX", "Matilda", "—", "indignant, plain-spoken", { portrait: "cast-donkey", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The donkey the LORD opened the mouth of (Numbers 22:28–30)." }),
  cine("balaam@trailer", "Balaam", "G17SuINrv2H9FC6nvetn", "Christopher", "an older man", "hired, conflicted, then awed", { personId: "balaam", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("aaron@trailer", "Aaron", "pqHfZKP75CvOlQylNhV4", "Bill", "an old man", "calm, priestly, gentle", { personId: "aaron", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // The Big Picture, Judges (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("deborah@trailer", "Deborah", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a woman in her prime", "commanding, certain, wise", { personId: "deborah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("gideon@trailer", "Gideon", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young man", "unsure, then bold", { personId: "gideon", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:gideon-men", "Gideon’s three hundred", "pNInz6obpgDQGcFmaJgB", "Adam", "men", "a battle cry", { portrait: "cast-gideon-men", status: "proposed", settings: { stability: 0.35, similarity_boost: 0.8 }, bio: "The three hundred men with trumpets, pitchers and torches (Judges 7)." }),
  cine("samson@trailer", "Samson", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a man in his prime", "strong, reckless, then broken", { personId: "samson", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  // The Big Picture, Ruth (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("ruth@trailer", "Ruth", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a young woman", "loyal, humble, resolute", { personId: "ruth", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("naomi@trailer", "Naomi", "pFZP5JQG7iQjIQuC4Bku", "Lily", "an older woman", "grieving, bitter, then glad", { personId: "naomi", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("boaz@trailer", "Boaz", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a man in his prime", "kind, warm, honourable", { personId: "boaz", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:women-bethlehem", "The women of Bethlehem", "hpp4J3VqNfWAUOO0d1Us", "Bella", "women", "joyful, warm", { portrait: "cast-women-bethlehem", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Naomi’s neighbours, who blessed the LORD at Obed’s birth (Ruth 4:14–17)." }),
  // The Big Picture, 1 Samuel (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("hannah@trailer", "Hannah", "hpp4J3VqNfWAUOO0d1Us", "Bella", "a young woman", "grieving, then overjoyed", { personId: "hannah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("samuel@young", "Samuel (a boy)", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a boy", "young, hushed, attentive", { personId: "samuel", stage: "1 Samuel 3 (a boy at Shiloh)", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("samuel@old", "Samuel", "pqHfZKP75CvOlQylNhV4", "Bill", "an old man", "grave, sorrowful, upright", { personId: "samuel", stage: "1 Samuel 8–16 (the old prophet)", status: "proposed", settings: { stability: 0.44, similarity_boost: 0.8 } }),
  cine("goliath@trailer", "Goliath", "f5KRUAmxOzuhrrp8V3zv", "Titan", "a giant", "booming, mocking", { personId: "goliath", status: "proposed", settings: { stability: 0.35, similarity_boost: 0.8 } }),
  cine("david@trailer", "David (young)", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young man", "bold, faithful, hunted", { personId: "david", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:women-singers", "The singing women", "cgSgspJ2msm6clMCkdW9", "Jessica", "women", "joyful, singing", { portrait: "cast-women-singers", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The women who came out singing after David’s victory (1 Samuel 18:6–7)." }),
  // The Big Picture, 2 Samuel (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("david@king", "David (king)", "iP95p4xoKVk53GoZ742B", "Chris", "a king in his prime", "passionate, broken, grateful", { personId: "david", stage: "2 Samuel (the king)", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("nathan@trailer", "Nathan", "pqHfZKP75CvOlQylNhV4", "Bill", "an old prophet", "piercing, fearless", { portrait: "cast-nathan", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 }, bio: "The prophet who brought God’s promise to David and confronted his sin (2 Samuel 7, 12)." }),
  // The Big Picture, 1 Kings (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("solomon@trailer", "Solomon", "cjVigY5qzO86Huf0OWal", "Eric", "a young king", "humble, thoughtful, then awed", { personId: "solomon", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:true-mother", "The true mother", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a young woman", "desperate, pleading", { portrait: "cast-true-mother", status: "proposed", settings: { stability: 0.35, similarity_boost: 0.8 } }),
  cine("elijah@trailer", "Elijah", "pNInz6obpgDQGcFmaJgB", "Adam", "a prophet", "fierce, bold; later spent and broken", { personId: "elijah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  // The Big Picture, 2 Kings (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("elisha@trailer", "Elisha", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young prophet", "earnest, steady, calm in danger", { personId: "elisha", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("hezekiah@trailer", "Hezekiah", "pqHfZKP75CvOlQylNhV4", "Bill", "a king", "urgent, faithful, praying", { portrait: "cast-hezekiah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:hilkiah", "Hilkiah the high priest", "V2bPluzT7MuirpucVAKH", "Bill Adams", "an old priest", "astonished, reverent", { portrait: "cast-hilkiah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, 1 Chronicles (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:jabez", "Jabez", "IKne3meq5aSn9XLyUdCD", "Charlie", "a man", "earnest, hopeful, praying", { portrait: "cast-jabez", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:levites", "The Levite singers", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "men", "joyful, singing", { portrait: "cast-levites", status: "proposed", settings: { stability: 0.35, similarity_boost: 0.8 } }),
  // The Big Picture, 2 Chronicles (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("jehoshaphat@trailer", "Jehoshaphat", "cjVigY5qzO86Huf0OWal", "Eric", "a king", "desperate, faithful, praying", { portrait: "cast-jehoshaphat", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:jahaziel", "Jahaziel the Levite", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young Levite", "ringing, sure", { portrait: "cast-jahaziel", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("cyrus@trailer", "Cyrus", "G17SuINrv2H9FC6nvetn", "Christopher", "a Persian king", "regal, proclaiming", { portrait: "cast-cyrus", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // The Big Picture, Ezra (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("ezra@trailer", "Ezra", "pqHfZKP75CvOlQylNhV4", "Bill", "a priest and scribe", "devoted, grave, broken in prayer", { portrait: "x-author-ezra", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, Nehemiah (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("nehemiah@trailer", "Nehemiah", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a cupbearer turned governor", "grieving, then resolute and rallying", { portrait: "x-author-nehemiah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:artaxerxes", "King Artaxerxes", "pqHfZKP75CvOlQylNhV4", "Bill", "a Persian king", "regal, curious", { portrait: "cast-artaxerxes", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // The Big Picture, Esther (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("esther@trailer", "Esther", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a young queen", "quiet courage, then fierce", { personId: "esther", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("mordecai@trailer", "Mordecai", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "an older man", "urgent, low, steadfast", { portrait: "x-mordecai", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("ahasuerus@trailer", "King Ahasuerus", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a Persian king", "regal, warm, expansive", { portrait: "cast-ahasuerus", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("haman@trailer", "Haman", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a proud official", "proud, bitter, humiliated", { portrait: "cast-haman", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  // The Big Picture, Proverbs (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:wisdom", "Wisdom", "pFZP5JQG7iQjIQuC4Bku", "Lily", "ageless", "clear, calling, joyful; Wisdom pictured as a woman (Proverbs 1, 8–9)", { portrait: "cast-wisdom", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // The Big Picture, Ecclesiastes (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("preacher@trailer", "The Preacher", "G17SuINrv2H9FC6nvetn", "Christopher", "an old king", "weary, searching, finally clear", { portrait: "cast-preacher", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // The Big Picture, Song of Solomon (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:the-beloved-bride", "The bride", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a young woman", "tender, longing, joyful", { portrait: "cast-bride", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:the-beloved", "The beloved", "cjVigY5qzO86Huf0OWal", "Eric", "a young man", "tender, warm, inviting", { portrait: "cast-beloved", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:reapers", "The reapers", "bIHbv24MWmeRgasZH58o", "Will", "men", "cheerful, hardworking", { portrait: "cast-reapers", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Boaz’s harvest workers, who answered his greeting with a blessing (Ruth 2:4)." }),
  cine("support:reaper-overseer", "The servant over the reapers", "IKne3meq5aSn9XLyUdCD", "Charlie", "a man", "respectful, observant", { portrait: "cast-reaper-overseer", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The servant Boaz set over his reapers, who told him who Ruth was (Ruth 2:5–7)." }),
  cine("support:near-kinsman", "The near kinsman", "G17SuINrv2H9FC6nvetn", "Christopher", "a man", "eager, then cautious", { portrait: "cast-near-kinsman", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The relative closer than Boaz, who would buy the land but not marry Ruth (Ruth 4:1–8)." }),
  cine("support:gate-elders", "The elders and the people at the gate", "V2bPluzT7MuirpucVAKH", "Bill Adams", "older men", "solemn, joyful", { portrait: "cast-gate-elders", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The ten elders of Bethlehem and the people at the gate, witnesses to Boaz’s redemption (Ruth 4:2, 4:11–12)." }),
  cine("support:daughters-jerusalem", "The friends", "cgSgspJ2msm6clMCkdW9", "Jessica", "young women", "bright, together", { portrait: "cast-daughters-jerusalem", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The daughters of Jerusalem, the friends who answer the lovers in the Song (Song of Solomon 1:4, 5:9, 6:1)." }),
  cine("support:her-brothers", "Her brothers", "IKne3meq5aSn9XLyUdCD", "Charlie", "young men", "protective, matter-of-fact", { portrait: "cast-her-brothers", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The beloved’s brothers, who worry over their little sister (Song of Solomon 8:8–9; 1:6)." }),
  cine("support:memucan", "Memucan", "G17SuINrv2H9FC6nvetn", "Christopher", "an older man", "grave, persuasive", { portrait: "cast-memucan", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "One of the seven princes of Persia and Media, who advised that Vashti be removed (Esther 1:14–21)." }),
  cine("support:king-servants", "The king’s servants", "IKne3meq5aSn9XLyUdCD", "Charlie", "men", "attentive, respectful", { portrait: "cast-king-servants", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Ahasuerus’ attendants at Susa, who advised the search for a queen and served him by night (Esther 2:2, 3:3, 6:3–5)." }),
  cine("support:zeresh", "Zeresh", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a woman", "cold, scheming, then afraid", { portrait: "cast-zeresh", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Haman’s wife, who urged him to build the gallows and then foresaw his fall (Esther 5:14, 6:13)." }),
  cine("support:harbonah", "Harbonah", "bIHbv24MWmeRgasZH58o", "Will", "a man", "quick, pointed", { portrait: "cast-harbonah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "One of the king’s eunuchs, who pointed out Haman’s gallows (Esther 1:10, 7:9)." }),
  cine("support:sinners", "The sinners", "N2lVS1w4EtoT3dr4eOWO", "Callum", "young men", "low, enticing", { portrait: "cast-sinners", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The gang who invite the son to lie in wait for blood and share the loot (Proverbs 1:10–19)." }),
  cine("support:adulteress", "The adulteress", "FGY2WhTYpPnrIDTdsKH5", "Laura", "a woman", "smooth, coaxing", { portrait: "cast-adulteress", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The woman who meets the simple young man at twilight with smooth words (Proverbs 7:10–23)." }),
  cine("support:folly", "Folly", "cgSgspJ2msm6clMCkdW9", "Jessica", "a woman", "loud, coaxing", { portrait: "cast-folly", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The foolish woman who sits at her door and calls to passers-by (Proverbs 9:13–18)." }),
  cine("support:agur", "Agur", "pqHfZKP75CvOlQylNhV4", "Bill", "an older man", "humble, searching", { portrait: "cast-agur", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "Agur son of Jakeh, whose words and numbered sayings make up Proverbs 30." }),
  cine("support:lemuel-mother", "King Lemuel’s mother", "XrExE9yKIg1WjnnlVkGX", "Matilda", "an older woman", "tender, earnest, regal", { portrait: "cast-lemuel-mother", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The queen mother whose teaching to her son King Lemuel is Proverbs 31." }),
  cine("support:noble-husband", "Her husband", "bIHbv24MWmeRgasZH58o", "Will", "a man", "proud, loving", { portrait: "cast-noble-husband", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 }, bio: "The husband of the worthy woman, respected at the city gate, who praises her (Proverbs 31:23, 28–29)." }),
  // The Big Picture, Isaiah (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("isaiah@trailer", "Isaiah", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a prophet", "awed, then resolute; tender and sorrowful", { personId: "isaiah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, Jeremiah (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("jeremiah@trailer", "Jeremiah", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young prophet", "afraid at first, then anguished and burning", { portrait: "x-author-jeremiah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  // The Big Picture, Lamentations (28 Nov 2026): trailer voices, proposed until the owner hears the trailer
  cine("support:mourner", "The mourner", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a man", "grieving, low; then quietly hopeful (Lamentations 3)", { portrait: "cast-mourner", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:daughter-zion", "Daughter Zion", "pFZP5JQG7iQjIQuC4Bku", "Lily", "a grieving woman", "weeping, pleading; the city pictured as a woman", { portrait: "cast-daughter-zion", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  // The Big Picture, Ezekiel and Hosea (28 Nov 2026): trailer voices, proposed until the owner hears the trailers
  cine("ezekiel@trailer", "Ezekiel", "pqHfZKP75CvOlQylNhV4", "Bill", "a priest in exile", "awed, humbled", { portrait: "x-author-ezekiel", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("hosea@trailer", "Hosea (trailer)", "iP95p4xoKVk53GoZ742B", "Chris", "a prophet", "tender, steady", { personId: "hosea", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, Joel, Amos, Obadiah and Jonah (28 Nov 2026): trailer voices, proposed until the owner hears them
  cine("joel@trailer", "Joel", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a prophet", "urgent, pleading, ringing", { portrait: "x-author-joel", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("amos@trailer", "Amos", "pNInz6obpgDQGcFmaJgB", "Adam", "a herdsman", "plain, blunt, fierce", { portrait: "x-author-amos", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("obadiah@trailer", "Obadiah", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a prophet", "stern, grave", { portrait: "x-author-obadiah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("jonah@trailer", "Jonah", "IKne3meq5aSn9XLyUdCD", "Charlie", "a reluctant prophet", "desperate, then bitter", { personId: "jonah", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  // The Big Picture, Micah to Malachi (28 Nov 2026): trailer voices, proposed until the owner hears them
  cine("micah@trailer", "Micah", "pqHfZKP75CvOlQylNhV4", "Bill", "a country prophet", "plain, searching, joyful", { portrait: "x-author-micah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("nahum@trailer", "Nahum", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a prophet", "grave, fierce, then warm", { portrait: "x-author-nahum", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("habakkuk@trailer", "Habakkuk", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a prophet", "anguished, questioning, then joyful", { portrait: "x-author-habakkuk", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("zephaniah@trailer", "Zephaniah", "G17SuINrv2H9FC6nvetn", "Christopher", "a prophet of royal descent", "urgent, then tender", { portrait: "x-author-zephaniah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("haggai@trailer", "Haggai", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "an old prophet", "firm, plain", { portrait: "x-author-haggai", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("zechariah@trailer", "Zechariah", "cjVigY5qzO86Huf0OWal", "Eric", "a young prophet", "joyful, ringing", { portrait: "x-author-zechariah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("malachi@trailer", "Malachi", "pqHfZKP75CvOlQylNhV4", "Bill", "a prophet", "quiet, sorrowful", { portrait: "x-author-malachi", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, Gospels and Acts (28 Nov 2026): trailer voices, proposed until the owner hears them
  cine("jesus@trailer", "Jesus", "cjVigY5qzO86Huf0OWal", "Eric", "a young man", "warm, clear, gentle, with quiet authority", { portrait: "x-jesus", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("peter@trailer", "Peter", "pNInz6obpgDQGcFmaJgB", "Adam", "a fisherman", "bold, warm, certain", { personId: "peter", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:centurion", "The centurion", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a Roman officer", "stunned, low", { portrait: "cast-centurion", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("mary@trailer", "Mary", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a young woman", "young, trusting", { personId: "mary", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:thief", "The thief on the cross", "IKne3meq5aSn9XLyUdCD", "Charlie", "a dying man", "weak, pleading", { portrait: "cast-thief", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("mary-magdalene@trailer", "Mary Magdalene", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a woman", "tearful, overjoyed", { personId: "mary-magdalene", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("thomas@trailer", "Thomas", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a disciple", "overwhelmed", { portrait: "thomas", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("stephen@trailer", "Stephen", "bIHbv24MWmeRgasZH58o", "Will", "a young deacon", "radiant, unafraid", { portrait: "cast-stephen", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("paul@trailer", "Paul", "pqHfZKP75CvOlQylNhV4", "Bill", "an apostle", "trembling at first; later urgent, warm, fervent", { personId: "paul", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:hebrews-author", "The writer to the Hebrews", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a teacher", "majestic, warm, rallying", { portrait: "cast-hebrews-author", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // The Big Picture, James to Revelation (28 Nov 2026): trailer voices, proposed until the owner hears them
  cine("james@trailer", "James", "SOYHLrjzK2X1ezoPC6cr", "Harry", "the brother of Jesus", "plain, blunt, warm", { portrait: "x-author-james", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("john@trailer", "John (the elder)", "G17SuINrv2H9FC6nvetn", "Christopher", "an aged apostle", "gentle, clear, tender; trembling in his vision", { portrait: "john", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("jude@trailer", "Jude", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "the brother of James", "urgent, then worshipful", { portrait: "x-author-jude", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // Bible Cinema, 1 Samuel (29 Nov 2026): voices, proposed until the owner hears chapter 1
  cine("elkanah@cinema", "Elkanah", "iP95p4xoKVk53GoZ742B", "Chris", "a man of about forty", "gentle, loving, a little helpless", { portrait: "cast-elkanah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("eli@cinema", "Eli the priest", "pqHfZKP75CvOlQylNhV4", "Bill", "an old priest", "stern at first, then kind", { portrait: "cast-eli", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // Bible Cinema, 1 Samuel 2–10 (29 Nov 2026): voices, proposed until the owner hears them
  cine("support:peninnah", "Peninnah", "FGY2WhTYpPnrIDTdsKH5", "Laura", "Elkanah's other wife", "mocking, provoking", { portrait: "cast-peninnah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:priest-servant", "The priest's servant", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young man", "rude, demanding", { portrait: "cast-priest-servant", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:worshipper", "A worshipper at Shiloh", "bIHbv24MWmeRgasZH58o", "Will", "a man", "uneasy, polite", { portrait: "cast-worshipper", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:man-of-god", "A man of God", "G17SuINrv2H9FC6nvetn", "Christopher", "a prophet", "grave, prophetic", { portrait: "cast-man-of-god", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:philistines", "The Philistines", "SOYHLrjzK2X1ezoPC6cr", "Harry", "soldiers and townsmen", "alarmed, afraid, desperate", { portrait: "cast-philistines", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:philistine-lords", "The lords of the Philistines", "N2lVS1w4EtoT3dr4eOWO", "Callum", "rulers", "uneasy, decisive", { portrait: "cast-philistine-lords", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:battle-messenger", "The runner from the battle", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young Benjamite", "breathless, grief-stricken", { portrait: "cast-battle-messenger", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:midwives", "The women attending her", "hpp4J3VqNfWAUOO0d1Us", "Bella", "women", "urgent, comforting", { portrait: "cast-midwives", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:phinehas-wife", "Phinehas' wife", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a dying mother", "broken, faint, grieving", { portrait: "cast-phinehas-wife", status: "proposed", settings: { stability: 0.35, similarity_boost: 0.8 } }),
  cine("support:diviners", "The Philistine priests and diviners", "G17SuINrv2H9FC6nvetn", "Christopher", "priests", "grave, measured", { portrait: "cast-diviners", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:messengers", "The messengers", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "men", "urgent", { portrait: "cast-messengers", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:kish", "Kish", "V2bPluzT7MuirpucVAKH", "Bill Adams", "Saul's father", "practical", { portrait: "cast-kish", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("saul@cinema", "Saul", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a tall young man", "worried, humble, guarded", { personId: "saul", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:saul-servant", "Saul's servant", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young servant", "hopeful, eager", { portrait: "cast-saul-servant", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:maidens", "The young women at the well", "cgSgspJ2msm6clMCkdW9", "Jessica", "young women", "cheerful", { portrait: "cast-maidens", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:saul-uncle", "Saul's uncle", "G17SuINrv2H9FC6nvetn", "Christopher", "an older man", "curious, eager", { portrait: "cast-saul-uncle", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:bystander", "A bystander", "IKne3meq5aSn9XLyUdCD", "Charlie", "a man", "dry, wry", { portrait: "cast-bystander", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:worthless", "Worthless fellows", "N2lVS1w4EtoT3dr4eOWO", "Callum", "men", "scornful", { portrait: "cast-worthless", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  // Bible Cinema, 1 Samuel 11–31 (29 Nov 2026): voices, proposed until the owner hears them
  cine("support:jabesh", "The men of Jabesh Gilead", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "townsmen", "desperate, pleading", { portrait: "cast-jabesh-men", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:nahash", "Nahash the Ammonite", "N2lVS1w4EtoT3dr4eOWO", "Callum", "an Ammonite king", "cruel, mocking", { portrait: "cast-nahash", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("jonathan@cinema", "Jonathan", "cjVigY5qzO86Huf0OWal", "Eric", "Saul's son", "brave, loyal, warm", { portrait: "x-jonathan", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:armor-bearer", "Jonathan's armor bearer", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young soldier", "loyal, eager", { portrait: "cast-armor-bearer", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:philistine-guard", "The Philistine guards", "N2lVS1w4EtoT3dr4eOWO", "Callum", "soldiers", "mocking, suspicious", { portrait: "cast-philistine-guard", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:ahijah", "Ahijah the priest", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a priest", "cautious", { portrait: "cast-ahijah-priest", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:agag", "Agag king of Amalek", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a captive king", "hopeful, then afraid", { portrait: "cast-agag", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:servants", "Saul's servants", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "courtiers", "worried, eager", { portrait: "cast-servants", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("david@cinema", "David", "TX3LPaxmHKxFdv7VOQHJ", "Liam", "a young shepherd, then a fugitive captain", "earnest, brave, humble", { personId: "david", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:goliath", "Goliath", "pNInz6obpgDQGcFmaJgB", "Adam", "a giant warrior", "booming, mocking", { personId: "goliath", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:jesse", "Jesse", "V2bPluzT7MuirpucVAKH", "Bill Adams", "an old farmer of Bethlehem", "fatherly", { portrait: "x-jesse", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:eliab", "Eliab", "N2lVS1w4EtoT3dr4eOWO", "Callum", "David's eldest brother", "angry, scornful", { portrait: "cast-eliab", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("abner@cinema", "Abner", "G17SuINrv2H9FC6nvetn", "Christopher", "the captain of Saul's army", "measured, startled", { portrait: "cast-abner", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("michal@cinema", "Michal", "XrExE9yKIg1WjnnlVkGX", "Matilda", "Saul's daughter", "loving, quick, frightened", { portrait: "michal", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:courier", "A messenger", "IKne3meq5aSn9XLyUdCD", "Charlie", "a runner", "urgent", { portrait: "cast-messenger", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:ahimelech", "Ahimelech the priest", "V2bPluzT7MuirpucVAKH", "Bill Adams", "the priest of Nob", "trembling, careful, sincere", { portrait: "cast-ahimelech", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("achish@cinema", "Achish king of Gath", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a Philistine king", "measured, pleased", { portrait: "cast-achish", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:gad", "Gad the prophet", "G17SuINrv2H9FC6nvetn", "Christopher", "a prophet", "urgent", { portrait: "cast-gad-prophet", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:doeg", "Doeg the Edomite", "N2lVS1w4EtoT3dr4eOWO", "Callum", "Saul's chief herdsman", "sly, cold", { portrait: "cast-doeg", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:davids-men", "David's men", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "fighting men", "afraid, eager", { portrait: "cast-davids-men", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:ziphites", "The Ziphites", "N2lVS1w4EtoT3dr4eOWO", "Callum", "informers", "sly", { portrait: "cast-ziphites", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("nabal@cinema", "Nabal", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a rich, harsh man", "sneering, drunk", { portrait: "x-nabal", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("abigail@cinema", "Abigail", "pFZP5JQG7iQjIQuC4Bku", "Lily", "Nabal's wise wife", "quick, wise, pleading", { portrait: "abigail", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:nabal-servant", "Nabal's servant", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young shepherd", "urgent", { portrait: "cast-nabal-servant", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("abishai@cinema", "Abishai", "iP95p4xoKVk53GoZ742B", "Chris", "Joab's brother", "eager, fierce", { portrait: "cast-abishai", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:medium", "The woman at Endor", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a medium", "suspicious, shrieking, kind", { portrait: "cast-medium", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:egyptian", "The Egyptian servant", "IKne3meq5aSn9XLyUdCD", "Charlie", "a sick young slave", "weak, afraid", { portrait: "cast-egyptian", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  // Bible Cinema, 2 Samuel 1–24 (29 Nov 2026): voices, proposed until the owner hears them; no two speakers share a
  // voice in the same episode (David stays Liam, as in 1 Samuel)
  cine("support:amalekite", "The Amalekite", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a young foreigner", "breathless, sly, eager", { portrait: "cast-amalekite", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("joab@cinema", "Joab", "pNInz6obpgDQGcFmaJgB", "Adam", "the captain of David's army", "hard, blunt, cold", { portrait: "cast-joab", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:asahel", "Asahel", "IKne3meq5aSn9XLyUdCD", "Charlie", "Joab's young brother", "breathless, stubborn", { portrait: "cast-asahel", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:ishbosheth", "Ishbosheth", "cjVigY5qzO86Huf0OWal", "Eric", "Saul's son, a weak king", "accusing, uncertain", { portrait: "cast-ishbosheth", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:rechab-baanah", "Rechab and Baanah", "N2lVS1w4EtoT3dr4eOWO", "Callum", "two raiding captains", "eager, proud", { portrait: "cast-rechab-baanah", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:jebusites", "The Jebusites", "N2lVS1w4EtoT3dr4eOWO", "Callum", "the people of Jerusalem", "mocking, smug", { portrait: "cast-jebusites", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("nathan@cinema", "Nathan the prophet", "pqHfZKP75CvOlQylNhV4", "Bill", "a prophet", "warm, then thundering", { portrait: "cast-nathan", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:ziba", "Ziba", "IKne3meq5aSn9XLyUdCD", "Charlie", "Saul's servant", "careful, obsequious", { portrait: "cast-ziba", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:mephibosheth", "Mephibosheth", "onwK4e9ZLuTAKqWW03F9", "Daniel", "Jonathan's lame son", "trembling, humble, sincere", { portrait: "cast-mephibosheth", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:ammon-princes", "The princes of Ammon", "N2lVS1w4EtoT3dr4eOWO", "Callum", "courtiers", "suspicious", { portrait: "cast-ammon-princes", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("bathsheba@cinema", "Bathsheba", "hpp4J3VqNfWAUOO0d1Us", "Bella", "Uriah's wife", "quiet, afraid", { personId: "bathsheba", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:uriah", "Uriah the Hittite", "onwK4e9ZLuTAKqWW03F9", "Daniel", "one of David's mighty men", "steadfast, loyal", { portrait: "x-uriah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:amnon", "Amnon", "N2lVS1w4EtoT3dr4eOWO", "Callum", "David's eldest son", "sullen, harsh", { portrait: "amnon", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:jonadab", "Jonadab", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "David's nephew", "sly, knowing", { portrait: "cast-jonadab", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("tamar@cinema", "Tamar", "EXAVITQu4vr4xnSDxMaL", "Sarah", "David's daughter", "frightened, pleading, desperate", { personId: "tamar", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("absalom@cinema", "Absalom", "cjVigY5qzO86Huf0OWal", "Eric", "David's son", "smooth, proud, bitter", { personId: "absalom", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:woman-tekoa", "The wise woman of Tekoa", "FGY2WhTYpPnrIDTdsKH5", "Laura", "a wise woman", "mournful, then bold", { portrait: "cast-woman-tekoa", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:ittai", "Ittai the Gittite", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a foreign captain", "loyal, firm", { portrait: "cast-ittai", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:shimei", "Shimei", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a man of Saul's family", "cursing, then groveling", { portrait: "cast-shimei", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:hushai", "Hushai the Archite", "V2bPluzT7MuirpucVAKH", "Bill Adams", "David's friend", "smooth, persuasive", { portrait: "cast-hushai", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:ahithophel", "Ahithophel", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a counselor", "cold, precise", { portrait: "cast-ahithophel", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:absaloms-men", "Absalom's servants", "N2lVS1w4EtoT3dr4eOWO", "Callum", "soldiers", "harsh", { portrait: "cast-absaloms-men", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:woman-bahurim", "The woman at Bahurim", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a householder's wife", "calm", { portrait: "cast-woman-bahurim", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:ahimaaz", "Ahimaaz", "IKne3meq5aSn9XLyUdCD", "Charlie", "a priest's son and runner", "eager, breathless", { portrait: "cast-ahimaaz", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:cushite", "The Cushite", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a runner", "proud, solemn", { portrait: "cast-cushite", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:watchman", "The watchman", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a watchman on the wall", "calling", { portrait: "cast-watchman", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:soldier", "A soldier", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "one of Joab's men", "hushed, firm", { portrait: "cast-soldier", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:barzillai", "Barzillai", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a very old man of Gilead", "old, gentle", { portrait: "cast-barzillai", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:judah", "The men of Judah", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "the tribe of Judah", "welcoming, defensive", { portrait: "cast-men-judah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:sheba", "Sheba son of Bichri", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a rebel", "rousing", { portrait: "cast-sheba", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:wise-woman", "The wise woman of Abel", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a wise woman", "firm, wise", { portrait: "cast-wise-woman-abel", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:gibeonites", "The Gibeonites", "N2lVS1w4EtoT3dr4eOWO", "Callum", "an aggrieved people", "cold, hard", { portrait: "cast-gibeonites", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:araunah", "Araunah the Jebusite", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a landowner", "surprised, generous", { portrait: "cast-araunah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  // Bible Cinema, 1 Kings 1–22 (29 Nov 2026): voices, proposed until the owner hears them; no two speakers share a
  // voice in the same episode
  cine("support:adonijah", "Adonijah", "cjVigY5qzO86Huf0OWal", "Eric", "David's son", "proud, smooth", { portrait: "adonijah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("solomon@cinema", "Solomon", "onwK4e9ZLuTAKqWW03F9", "Daniel", "the young king", "measured, wise, calm", { personId: "solomon", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:benaiah", "Benaiah", "G17SuINrv2H9FC6nvetn", "Christopher", "captain of the guard", "ringing, commanding", { portrait: "cast-benaiah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:first-woman", "The first woman", "EXAVITQu4vr4xnSDxMaL", "Sarah", "a young mother", "desperate, anguished", { portrait: "cast-true-mother", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:second-woman", "The second woman", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "a young mother", "shrill, cold", { portrait: "cast-second-woman", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:hiram", "Hiram king of Tyre", "G17SuINrv2H9FC6nvetn", "Christopher", "a king", "delighted, businesslike", { portrait: "cast-hiram", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:queen-of-sheba", "The queen of Sheba", "pFZP5JQG7iQjIQuC4Bku", "Lily", "a queen", "amazed, gracious", { portrait: "cast-queen-of-sheba", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:hadad", "Hadad the Edomite", "IKne3meq5aSn9XLyUdCD", "Charlie", "an exiled prince", "earnest, firm", { portrait: "cast-hadad", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:pharaoh", "Pharaoh", "pNInz6obpgDQGcFmaJgB", "Adam", "the king of Egypt", "puzzled, grand", { portrait: "cast-pharaoh-solomon", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("ahijah@cinema", "Ahijah the prophet", "V2bPluzT7MuirpucVAKH", "Bill Adams", "an old prophet of Shiloh", "prophetic, grave", { portrait: "cast-ahijah-prophet", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:rehoboam", "Rehoboam", "cjVigY5qzO86Huf0OWal", "Eric", "Solomon's son", "uncertain, then harsh", { portrait: "x-rehoboam", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:old-men", "The old men", "V2bPluzT7MuirpucVAKH", "Bill Adams", "Solomon's counselors", "wise, gentle", { portrait: "cast-old-men", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:young-men", "The young men", "N2lVS1w4EtoT3dr4eOWO", "Callum", "Rehoboam's friends", "arrogant", { portrait: "cast-young-men", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:jeroboam", "Jeroboam", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "the king of Israel", "scheming, furious, anxious", { portrait: "cast-jeroboam", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:old-prophet", "The old prophet", "V2bPluzT7MuirpucVAKH", "Bill Adams", "an old prophet of Bethel", "smooth, then trembling", { portrait: "cast-old-prophet", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:asa", "Asa king of Judah", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a king", "urgent", { portrait: "cast-asa", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("elijah@cinema", "Elijah", "pNInz6obpgDQGcFmaJgB", "Adam", "the prophet", "fierce, prophetic, weary", { personId: "elijah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("ahab@cinema", "Ahab", "SOYHLrjzK2X1ezoPC6cr", "Harry", "the king of Israel", "curt, sulking, bitter", { portrait: "cast-ahab", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:widow-zarephath", "The widow of Zarephath", "FGY2WhTYpPnrIDTdsKH5", "Laura", "a poor widow", "hopeless, then wondering", { portrait: "cast-widow-zarephath", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:obadiah", "Obadiah", "V2bPluzT7MuirpucVAKH", "Bill Adams", "Ahab's steward", "startled, afraid", { portrait: "cast-obadiah-steward", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:baal-prophets", "The prophets of Baal", "N2lVS1w4EtoT3dr4eOWO", "Callum", "four hundred and fifty prophets", "frenzied", { portrait: "cast-baal-prophets", status: "proposed", settings: { stability: 0.38, similarity_boost: 0.8 } }),
  cine("support:elijah-servant", "Elijah's servant", "IKne3meq5aSn9XLyUdCD", "Charlie", "a young servant", "flat, then excited", { portrait: "cast-elijah-servant", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("jezebel@cinema", "Jezebel", "Xb7hH8MSUJpSbSDYk0k2", "Alice", "the queen", "venomous, cold, scornful", { portrait: "cast-jezebel", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("elisha@cinema", "Elisha", "cjVigY5qzO86Huf0OWal", "Eric", "a young farmer called to be a prophet", "eager", { personId: "elisha", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:benhadad-messengers", "Ben Hadad's messengers", "IKne3meq5aSn9XLyUdCD", "Charlie", "heralds", "arrogant", { portrait: "cast-benhadad-messengers", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:benhadad", "Ben Hadad king of Syria", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a king", "mocking, careless", { portrait: "cast-benhadad", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:prophet", "A prophet", "V2bPluzT7MuirpucVAKH", "Bill Adams", "one of the sons of the prophets", "proclaiming, grave", { portrait: "cast-prophet", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:syrian-servants", "The Syrian servants", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "courtiers of Syria", "scheming, pleading", { portrait: "cast-syrian-servants", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:naboth", "Naboth", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a man of Jezreel", "firm", { portrait: "cast-naboth", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:false-witnesses", "Two false witnesses", "N2lVS1w4EtoT3dr4eOWO", "Callum", "worthless men", "loud, false", { portrait: "cast-false-witnesses", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:city-elders", "The elders of Jezreel", "V2bPluzT7MuirpucVAKH", "Bill Adams", "the town's elders", "flat", { portrait: "cast-city-elders", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:jehoshaphat", "Jehoshaphat king of Judah", "V2bPluzT7MuirpucVAKH", "Bill Adams", "a king", "loyal, uneasy", { portrait: "cast-jehoshaphat", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:prophets-400", "The four hundred prophets", "bIHbv24MWmeRgasZH58o", "Will", "the king's prophets", "confident", { portrait: "cast-prophets-400", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:zedekiah", "Zedekiah son of Chenaanah", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a court prophet", "theatrical, sneering", { portrait: "cast-zedekiah-prophet", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("micaiah@cinema", "Micaiah", "onwK4e9ZLuTAKqWW03F9", "Daniel", "a prophet", "firm, grave", { portrait: "cast-micaiah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:syrian-captains", "The Syrian captains", "G17SuINrv2H9FC6nvetn", "Christopher", "chariot captains", "shouting", { portrait: "cast-syrian-captains", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:ahaziah", "Ahaziah son of Ahab", "cjVigY5qzO86Huf0OWal", "Eric", "a king", "offering", { portrait: "cast-ahaziah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  // Bible Cinema, Genesis (30 Nov 2026): proposed until the owner hears them
  cine("adam@cinema", "Adam", "IKne3meq5aSn9XLyUdCD", "Charlie", "the first man", "wondering, joyful", { personId: "adam", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("eve@cinema", "Eve", "EXAVITQu4vr4xnSDxMaL", "Sarah", "the first woman", "innocent, then ashamed, tender", { personId: "eve", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:lamech-cain", "Lamech, of Cain's line", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a proud man of Cain's line", "boastful, menacing", { portrait: "cast-lamech-cain", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:lamech", "Lamech, Noah's father", "V2bPluzT7MuirpucVAKH", "Bill Adams", "an old man of Seth's line", "weary, hopeful", { portrait: "x-lamech", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("noah@cinema", "Noah", "onwK4e9ZLuTAKqWW03F9", "Daniel", "an old man", "grave, solemn", { personId: "noah", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:babel", "The builders of Babel", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a crowd of builders", "eager, proud", { portrait: "cast-babel-builders", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("sarah@cinema", "Sarah", "pFZP5JQG7iQjIQuC4Bku", "Lily", "Abraham's wife", "dignified, wry, then wondering", { personId: "sarah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("hagar@cinema", "Hagar", "FGY2WhTYpPnrIDTdsKH5", "Laura", "an Egyptian servant", "afraid, then awed", { personId: "hagar", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:melchizedek", "Melchizedek", "G17SuINrv2H9FC6nvetn", "Christopher", "king of Salem, priest of God Most High", "solemn, blessing", { portrait: "cast-melchizedek", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:king-sodom", "The king of Sodom", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a king", "smooth, bargaining", { portrait: "cast-king-sodom", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("angel@cinema", "The angel of the LORD", "nPczCjzI2devNBz1zQrb", "Brian", "a messenger of God", "calm, kind, sure", { portrait: "cast-angel-lord", status: "proposed", settings: { stability: 0.45, similarity_boost: 0.8 } }),
  cine("support:lot", "Lot", "cjVigY5qzO86Huf0OWal", "Eric", "Abraham's nephew", "anxious, courteous, afraid", { portrait: "cast-lot", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:sodom-men", "The men of Sodom", "N2lVS1w4EtoT3dr4eOWO", "Callum", "a mob", "menacing, shouting", { portrait: "cast-sodom-men", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:lot-daughter", "Lot's elder daughter", "cgSgspJ2msm6clMCkdW9", "Jessica", "a young woman", "low, scheming", { portrait: "cast-lot-daughters", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:abimelech", "Abimelech king of Gerar", "CwhRBWXzGAHq8TQ4Fs17", "Roger", "a king", "afraid, indignant, generous", { portrait: "cast-abimelech-gerar", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:hittites", "The children of Heth", "N2lVS1w4EtoT3dr4eOWO", "Callum", "the elders of Hebron", "courteous", { portrait: "cast-hittites", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:idol-maker", "The idol makers", "N2lVS1w4EtoT3dr4eOWO", "Callum", "the craftsmen who make carved images", "eager, self-satisfied", { portrait: "cast-babel-builders", status: "proposed", settings: { stability: 0.4, similarity_boost: 0.8 } }),
  cine("support:nations", "The nations", "N2lVS1w4EtoT3dr4eOWO", "Callum", "the peoples gathered as witnesses", "grudging", { portrait: "cast-hittites", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:ephron", "Ephron the Hittite", "SOYHLrjzK2X1ezoPC6cr", "Harry", "a landowner", "smooth, generous", { portrait: "cast-ephron", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("support:abraham-servant", "Abraham's servant", "G17SuINrv2H9FC6nvetn", "Christopher", "Abraham's oldest servant", "careful, devout, earnest", { portrait: "cast-abraham-servant", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("rebekah@cinema", "Rebekah", "XrExE9yKIg1WjnnlVkGX", "Matilda", "a young woman", "warm, quick, sure", { personId: "rebekah", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("laban@cinema", "Laban", "SOYHLrjzK2X1ezoPC6cr", "Harry", "Rebekah's brother", "hearty, shrewd", { portrait: "x-laban", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
  cine("esau@cinema", "Esau", "pNInz6obpgDQGcFmaJgB", "Adam", "a hunter", "rough, impulsive", { personId: "esau", status: "proposed", settings: { stability: 0.42, similarity_boost: 0.8 } }),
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
