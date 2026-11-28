// Sounds shared by every book trailer ("The Big Picture"): generated once — the cache key is the prompt, so keep
// these prompts unchanged or they will be made (and paid for) again.
//   trailer-boom / trailer-riser — impacts and risers (Job and Daniel v1)
//   sig-bc — the collection's permanent signature (owner, 28 Nov 2026: "The opening and closing musical signatures
//            must share the same recognizable melodic identity"): one recording, its first 6 s open every trailer and
//            its last 10 s close it
import type { Sound } from "./types";

const fx = (id: string, prompt: string): Sound => ({ id, layer: "sfx", provenance: "elevenlabs", model: "eleven_text_to_sound_v3", prompt, cls: "atmosphere" });
const music = (id: string, seconds: number, prompt: string): Sound => ({ id, layer: "music", provenance: "elevenlabs", model: "music_v2_5", seconds, cls: "atmosphere",
  prompt: `Original cinematic signature, instrumental only: ${prompt} No vocals, no pop drums, not imitating any existing film score or studio logo.` });

export const TRAILER_FX: Sound[] = [
  fx("trailer-boom", "A single huge cinematic trailer impact: a deep sub-bass boom with a metallic hit and a long dark rumbling tail that fades out. No music, no voices."),
  fx("trailer-riser", "A cinematic trailer riser: tension building over four seconds with rising strings and a whoosh, ending in a sharp impact hit. No melody, no voices."),
  // ONE signature, so the opening and the closing share the same melody: 0–6 s open, 6–16 s close
  music("sig-bc", 16, "the signature of a collection of Bible films, in two parts built on ONE three-note rising ney flute motif. 0–6 s, the opening: one deep frame-drum hit and a low string swell, the ney plays the three-note motif into a warm open chord, then a breath of near-silence at 6 s. 6–16 s, the closing: the same three-note motif answered by full warm strings and a soft frame drum, resolving into a luminous final chord that rings and fades. Ancient, majestic, reverent."),
];
