// Recordings held back from release until their rights are confirmed (docs/legal/MEDIA_RIGHTS_REVIEW.md).
// Held items stay in Storage and in the content files, untouched; the Reader shows the ordinary chapter instead, the
// Teachings list leaves them out, and the server answers 404 for their files. Empty a list to release what it holds.
//
// Why these: the Scripture Audio chapters and teachings were made with Fish Audio's free model (s2.1-pro-free), whose terms
// for public use are not confirmed (third-party summaries describe it as personal, non-commercial use only). The Bible
// Cinema episodes play sounds made on a free ElevenLabs account (28 Nov 2026, 15:37 UTC: "dan-doors" and "dan-march";
// free-plan output is non-commercial and needs attribution).

const range = (book: string, from: number, to: number, skip: number[] = []) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !skip.includes(n)).map((n) => `${book}-${n}`);

/** Scripture Audio chapter ids (dramas.ts) */
export const HELD_DRAMAS: ReadonlySet<string> = new Set([
  ...range("1SA", 1, 31),
  ...range("2SA", 1, 24),
  ...range("DAN", 1, 12, [3]),
  ...range("EXO", 21, 23), ...range("EXO", 25, 31), ...range("EXO", 35, 39),
  ...range("PRO", 10, 29),
]);

/** teaching ids (teachings.ts) */
export const HELD_TEACHINGS: ReadonlySet<string> = new Set<string>([
  // read by Fish's free model in the "calm storyteller male" voice
  "do-not-be-afraid", "sure-of-what-we-cannot-see", "the-lord-is-my-shepherd", "while-he-was-still-far-off",
]);

/** Bible Cinema episode ids (cinema/*.ts) whose published render contains a free-plan ElevenLabs sound */
export const HELD_EPISODES: ReadonlySet<string> = new Set<string>(["1SA-3", "1SA-5", "1SA-29", "2SA-5", "GEN-14", "EST-5"]);

// ── Media profiles ──────────────────────────────────────────────────────────────────────────────────────────────
// "public" (the default, bibleever.com): everything above is held.
// "private-personal": an owner-only install for the owner's own personal, non-commercial listening (the self-hosted
// install; the server needs MEDIA_PROFILE=private-personal AND Cloudflare Access configured, see server/media-profile.ts).
// It releases only what that use is allowed for:
//   - Scripture Audio on Fish's free model read by Adrian, one of Fish's OFFICIAL voices (free-plan output: personal,
//     non-commercial use);
//   - the six Cinema episodes whose only restricted part is the two free-plan ElevenLabs sounds (non-commercial, with
//     attribution: CREDITS below, shown in the player).
// Still held there: anything read by a Fish COMMUNITY voice ("Bible Story Teller": 1-2 Samuel and Daniel; "calm
// storyteller male": the four teachings), whose voice licences are unknown, and every trailer.
export type MediaProfile = "public" | "private-personal";

/** released on a private-personal install: Fish free model, official voice Adrian */
export const PRIVATE_DRAMAS: ReadonlySet<string> = new Set([
  ...range("EXO", 21, 23), ...range("EXO", 25, 31), ...range("EXO", 35, 39),
  ...range("PRO", 10, 29),
]);

/** released on a private-personal install, with the attribution in CREDITS */
export const PRIVATE_EPISODES: ReadonlySet<string> = HELD_EPISODES;

const FREE_PLAN_SOUNDS = "Two sound effects (doors, marching) were made with ElevenLabs (elevenlabs.io) on its free plan; for personal, non-commercial listening only.";
/** attribution a released recording must show */
export const CREDITS: Readonly<Record<string, string>> = Object.fromEntries([...PRIVATE_EPISODES].map((id) => [id, FREE_PLAN_SOUNDS]));

/** Scripture Audio chapter held under this profile */
export const isHeldDrama = (id: string, profile: MediaProfile = "public") =>
  HELD_DRAMAS.has(id) && !(profile === "private-personal" && PRIVATE_DRAMAS.has(id));

/** The Big Picture is off in this release, so its trailers (ids <BOOK>-0) are held too, on every profile; Daniel's has free-plan lines and sounds */
export const isHeldEpisode = (id: string, profile: MediaProfile = "public") =>
  /^[A-Z0-9]{2,4}-0$/.test(id) || (HELD_EPISODES.has(id) && !(profile === "private-personal" && PRIVATE_EPISODES.has(id)));
