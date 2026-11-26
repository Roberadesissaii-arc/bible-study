// The zero-credit reference reproduction (owner's Gate 1 condition): the approved Joshua 2 rooftop sample rebuilt by
// the new engine from the six original ElevenLabs recordings plus local sound design — nothing generated.
// Pacing comes from the approved mix itself: the four performances were located in reference/scarlet-cord.mp3 by
// cross-correlation (starts 4.20, 20.10, 26.10, 41.00 s; envelope correlation ≥ 0.98), which gives the gaps below.
import type { Episode } from "./types";
import { JOS_2 } from "./jos-2";

const uses = new Set(["ref-rooftop", "ref-score", "loc-wind-night", "loc-wind-gusts", "loc-flax", "loc-city-far", "loc-insects", "loc-roof-steps", "loc-flax-aside", "loc-cloth", "loc-cloth-2"]);
const s4 = JOS_2.scenes.find((s) => s.id === "s4")!;
const take = (id: string) => s4.beats.find((b) => b.id === id)!;

export const JOS_2_REFERENCE: Episode = {
  ...JOS_2,
  id: "JOS-2-REF", version: 1, title: "The Scarlet Cord — reference remix", refs: ["JOS 2:9-14"], status: "draft",
  synopsis: "The approved rooftop scene, rebuilt by the production engine from the original recordings.",
  mix: { duckMusic: 9, duckEnvironment: 6 },
  sounds: JOS_2.sounds.filter((s) => uses.has(s.id)),
  scenes: [{
    id: "roof", title: "Faith in the darkness", ref: "JOS 2:9-14", purpose: "Engine integration test: reproduce the approved sample's pacing and balance.", preset: "rooftop-night",
    beds: [
      { id: "r-roof", layer: "environment", sound: "ref-rooftop", gain: -11, fadeIn: 1, fadeOut: 3, duck: true, loop: true },
      { id: "r-wind", layer: "environment", sound: "loc-wind-night", gain: -24, fadeIn: 1.5, fadeOut: 3, loop: true },
      { id: "r-gusts", layer: "environment", sound: "loc-wind-gusts", gain: -26, fadeIn: 4, fadeOut: 3, loop: true },
      { id: "r-flax", layer: "environment", sound: "loc-flax", gain: -25, fadeIn: 2, fadeOut: 3, loop: true, pan: 0.25 },
      { id: "r-insects", layer: "environment", sound: "loc-insects", gain: -32, fadeIn: 4, fadeOut: 3, loop: true },
      { id: "r-city", layer: "human", sound: "loc-city-far", gain: -30, fadeIn: 4, fadeOut: 3, loop: true, pan: -0.35 },
      // the score enters with the scene (as in the approved mix) and is lowered under speech
      { id: "r-score", layer: "music", sound: "ref-score", gain: -7, fadeIn: 0.6, fadeOut: 5, duck: true, tail: 0 },
    ],
    beats: [
      { id: "r.0", kind: "silence", seconds: 4.2, cls: "atmosphere" },
      { id: "r.steps", kind: "sfx", sound: "loc-roof-steps", gain: -8, cls: "action-interpreted", why: "She came up to the roof (2:8).", at: "r.0.start", offset: 0.5, distance: "near", pan: 0.3 },
      { id: "r.flax", kind: "sfx", sound: "loc-flax-aside", gain: -8, cls: "action-interpreted", why: "Under the flax (2:6).", at: "r.0.start", offset: 2.6, distance: "close", pan: -0.1 },
      { ...take("4.6"), id: "r.1", gap: 1.5 },
      { id: "r.cloth", kind: "sfx", sound: "loc-cloth", gain: -10, cls: "action-interpreted", why: "Movement; no claim.", at: "r.1.end", offset: 0.25, distance: "close", pan: -0.25 },
      { ...take("4.7"), id: "r.2", gap: 1.44 },
      { ...take("4.8"), id: "r.3", gap: 1.7 },
      { id: "r.cloth2", kind: "sfx", sound: "loc-cloth-2", gain: -10, cls: "action-interpreted", why: "Movement; no claim.", at: "r.3.end", offset: 0.4, distance: "close", pan: 0.2 },
      { ...take("4.12"), id: "r.4", gap: 0 },
      { id: "r.end", kind: "silence", seconds: 6.32, cls: "atmosphere" },
    ],
  }],
};
