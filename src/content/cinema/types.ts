// Bible Cinema: dramatized audio episodes, kept apart from Scripture Audio (src/content/dramas.ts).
// An episode is data only: scenes made of beats (lines, narration, effects, silence) plus the layers that run under
// them (environment beds, music). No times are written here — the engine measures every recording and calculates
// each start and end (scripts/cinema). No imports: the page, the server, the tests and the engine all read this.

/** How a beat relates to Scripture. Every spoken line and every action carries one. */
export type Classification =
  | "scripture-exact"      // the selected translation, word for word (checked automatically)
  | "scripture-paraphrase" // the meaning of a passage in other words
  | "dramatized"           // dialogue written for the adaptation
  | "action-stated"        // an action Scripture states
  | "action-interpreted"   // how the production stages an action (or the sound details of a stated one)
  | "atmosphere";          // sound only: setting, weather, distant life — makes no claim

export type Layer = "dialogue" | "narrator" | "environment" | "sfx" | "human" | "music" | "transition";

/** where a sound sits: distance drives gain, a high-cut and how much room is heard */
export type Distance = "intimate" | "close" | "near" | "mid" | "far" | "distant";

export interface Delivery {
  emotion?: string;
  /** 0 (whisper-quiet) – 1 (full voice): sets the performance gain after loudness matching */
  intensity?: number;
  speed?: number;
  whisper?: boolean;
  shout?: boolean;
}

/** One element of a scene, in order. `at` anchors a non-dialogue beat to another beat instead of the sequence. */
export interface Beat {
  id: string;
  kind: "line" | "narration" | "sfx" | "silence";
  /** cast key (episode.cast) for lines and narration */
  who?: string;
  /** spoken text; [short tags] are delivery directions and never spoken */
  text?: string;
  /** effect id (episode.sounds) for sfx beats */
  sound?: string;
  seconds?: number; // silence length; for an effect, cut it to this many seconds (faded out)
  cls: Classification;
  /** e.g. "JOS 2:11" or "JOS 2:9-11" */
  ref?: string;
  /** why a dramatized line or interpreted action is faithful (required for those) */
  why?: string;
  delivery?: Delivery;
  distance?: Distance;
  /** stereo position −1 (left) … 1 (right); kept subtle by the mixer */
  pan?: number;
  /** extra seconds after this beat before the next starts (defaults by kind) */
  gap?: number;
  /** "4.3.start" / "4.3.end" (+ offset): placed against another beat rather than in sequence; only these may overlap */
  at?: string;
  offset?: number;
  /** an intentional overlap with the previous dialogue (seconds of overlap). Without it, speech never overlaps. */
  overlap?: number;
  gain?: number; // dB, performance/mix adjustment
  /** this beat's own acoustic space (a preset id), instead of the scene's — e.g. the LORD's voice in "heavenly" */
  space?: string;
  /** a voice treatment in the mix: "divine" makes the voice deeper and fuller (bass, warmth, compression; no credits) */
  voiceFx?: "divine";
  /** an already-recorded, approved performance used as is (never regenerated) */
  take?: string;
  /** "script": the text below is what is (or will be) sent; "unverified-transcript": the words of an existing take,
   *  heard by offline recognition only — not checked against Scripture until a verified transcript exists */
  textStatus?: "script" | "unverified-transcript";
}

/** a bed that runs under part of a scene: environment, distant human activity, or music */
export interface Bed {
  id: string;
  layer: "environment" | "human" | "music";
  sound: string;
  /** beat anchors; default: scene start … scene end */
  from?: string;
  to?: string;
  lead?: number; // seconds before `from`
  tail?: number; // seconds after `to`
  gain: number; // dB at the bus
  fadeIn?: number;
  fadeOut?: number;
  /** lower this bed under dialogue (side-chain) */
  duck?: boolean;
  loop?: boolean;
  /** start this many seconds into the source */
  skip?: number;
  pan?: number;
}

/** A sound asset the episode uses, and where it comes from. Nothing local is presented as generated. */
export interface Sound {
  id: string;
  layer: Layer;
  provenance: "elevenlabs" | "local" | "reused" | "licensed";
  /** for generation: the full description (specific: material, distance, movement, space; "no voices, no music") */
  prompt?: string;
  model?: string;
  seconds?: number;
  loop?: boolean;
  /** an existing file (reference pack, library) — reused, never regenerated */
  file?: string;
  /** local sound design recipe (scripts/cinema/procedural.ts) */
  recipe?: string;
  cls: Classification;
  note?: string;
}

export interface Scene {
  id: string;
  title: string;
  /** source passage range, e.g. "JOS 2:8-14" */
  ref: string;
  purpose: string;
  /** acoustic preset (src/lib/cinema/presets.ts) */
  preset: string;
  beds: Bed[];
  beats: Beat[];
}

export interface Episode {
  id: string;
  version: number;
  title: string;
  translation: "WEB";
  /** one or more passages; multi-chapter episodes list each */
  refs: string[];
  /** "trailer": a short cinematic recap of a whole book ("The Big Picture"), offered on every chapter of that book */
  kind?: "trailer";
  synopsis: string;
  setting: string;
  genre: "historical-narrative" | "gospel-narrative" | "poetry" | "prophecy" | "wisdom" | "epistle";
  disclaimer: string;
  /** cast key → registry id (src/content/cast.ts) */
  cast: Record<string, string>;
  sounds: Sound[];
  scenes: Scene[];
  /** mix settings for this episode (dB of ducking under speech); defaults in scripts/cinema/mix.ts */
  /** duckSfx: dB the effects dip while someone speaks (default 0, not ducked) */
  mix?: { duckMusic?: number; duckEnvironment?: number; duckSfx?: number; musicGain?: number; environmentGain?: number };
  /** where it stands: script → approvals → render → publication (each gate is a recorded approval) */
  status: "draft" | "script-approved" | "sample-approved" | "rendered" | "published";
}

/** What the player reads next to the audio (made by the engine). */
export interface CinemaManifest {
  id: string;
  version: number;
  title: string;
  synopsis: string;
  refs: string[];
  disclaimer: string;
  duration: number;
  scenes: { id: string; title: string; ref: string; t: number; end: number }[];
  cast: { key: string; name: string; personId?: string }[];
  peaks?: number[];
  /** every spoken line, for the player's bars (who speaks, a short snippet, when) */
  segments?: { t: number; end: number; who: string; text: string; scene: string }[];
  preview?: boolean;
}
