// When scheduled teachings open (owner, 5 Dec 2026: "Some of the teaching must be locked… if it is released tomorrow,
// it should say open tomorrow"). One opens a day at 6:00 AM Eastern (11:00 UTC). Until then the next one to open shows
// as a locked card with its opening time, the ones after it stay hidden, and the server refuses their audio.
// When one opens, the production server sends a notification to every device that turned on "New teachings"
// (server/teaching-announce.ts), with the title and line below (a test checks they match teachings.ts).
// A teaching's `published` time (teachings.ts) is its opening time, so the New badge moves to it when it opens.
// Kept apart from teachings.ts so the server can read it without the teachings' text.
export interface Scheduled { opens: string; title: string; line: string }
export const TEACHING_SCHEDULE: Readonly<Record<string, Scheduled>> = {
  "the-pleasure-and-the-price": { opens: "2026-12-05T11:00:00Z", title: "The Pleasure and the Price", line: "Proverbs 7 and the prodigal son: sight, insight, and the road back to the Father." },
  "while-it-is-still-day": { opens: "2026-12-06T11:00:00Z", title: "While It Is Still Day", line: "Ecclesiastes 12:1: remember your Creator now, and return to God before the darkness comes." },
  "chasing-the-wind": { opens: "2026-12-07T11:00:00Z", title: "Chasing the Wind", line: "Ecclesiastes 1:2: why a king who had everything called it vanity, and the peace the world cannot give." },
  "what-pleases-the-lord": { opens: "2026-12-08T11:00:00Z", title: "What Pleases the Lord", line: "From “Is this a sin?” to “Does this honor my Savior?”: surrendering our desires to God." },
};
export const TEACHING_OPENS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(TEACHING_SCHEDULE).map(([id, s]) => [id, s.opens]));

/** a teaching is open when it has no opening time or that time has passed */
export const isTeachingOpen = (id: string, now = Date.now()) => {
  const at = TEACHING_OPENS[id];
  return !at || Date.parse(at) <= now;
};
