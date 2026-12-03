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

/** The Big Picture is off in this release, so its trailers (ids <BOOK>-0) are held too; Daniel's has free-plan lines and sounds */
export const isHeldEpisode = (id: string) => HELD_EPISODES.has(id) || /^[A-Z0-9]{2,4}-0$/.test(id);
