// Teachings and podcasts for the Study Plans page (Plans · Teachings · Podcasts).
// Both lists are EMPTY on purpose: nothing is listed until a real recording exists and the owner has approved it.
// Never add an entry that points at audio that hasn't been made, and never make the audio from here: recordings are
// paid (ElevenLabs) and go through the owner's approval gates (CLAUDE.md §5), like Scripture Audio and Bible Cinema.
import type { Ref } from "@/lib/refs";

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
  /** ISO date it was published */
  published: string;
  /** what is Scripture and what is authored, said plainly (shown under the player) */
  notice: string;
  /** a transcript, when there is one (public/ path or Storage path) */
  transcript?: string;
  /** a plan this goes with, so its sessions can link to it */
  planId?: string;
}

/** A teaching: one talk on a passage or a theme, usually 5–15 minutes. */
export interface Teaching extends Listen {
  kind: "teaching";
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

export const TEACHINGS: Teaching[] = [];
export const PODCAST_SHOWS: PodcastShow[] = [];
export const PODCAST_EPISODES: PodcastEpisode[] = [];
