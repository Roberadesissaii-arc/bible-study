// Credit estimates for an episode's paid assets — always two figures: ElevenLabs' published rates (the ceiling) and
// costs observed on this account (history, not a promise). Reused and local assets cost nothing and are listed so.
import type { Episode } from "@/content/cinema/types";

export interface Rates { ttsPerChar: number; sfxPerSec: number; sfxPerGen: number; musicPerSec: number; sttPerSec: number }
/** Published (in-app credits, read 26 Nov 2026): v4 1/char; sound effects 40/s with a set duration or 200 per auto-length
 *  generation; music ≈ 900/min; speech-to-text 330/min. */
export const PUBLISHED: Rates = { ttsPerChar: 1, sfxPerSec: 40, sfxPerGen: 200, musicPerSec: 15, sttPerSec: 5.5 };
/** Observed: Daniel 3 narration ≈ 0.4/char (character-cost header); Joshua 2 reference pack: rooftop atmosphere
 *  83 credits for 25 s (≈ 3.3/s), score 675 for 45 s (15/s); earlier effects ≈ 10/s; speech-to-text ≈ 0.3/s.
 *  The higher effect figure is used so the observed column is not optimistic. */
export const OBSERVED: Rates = { ttsPerChar: 0.4, sfxPerSec: 10, sfxPerGen: 60, musicPerSec: 15, sttPerSec: 0.3 };

export interface EstimateRow { id: string; kind: "dialogue" | "narration" | "sfx" | "music" | "verify"; basis: string; published: number; observed: number; reused?: boolean }

const spokenLen = (t: string) => t.replace(/\s+/g, " ").trim().length; // tags are sent and billed
const AUTO_SFX = 6; // seconds assumed for an auto-length effect

/** Estimate one episode, or only the beats/scenes a filter keeps (for a sample). */
export function estimate(ep: Episode, keep: (sceneId: string, beatId?: string) => boolean = () => true, opts: { retake?: { dialogue: number; sfx: number; music: number } } = {}) {
  const rows: EstimateRow[] = [];
  const usedSounds = new Set<string>();
  for (const sc of ep.scenes) {
    for (const b of sc.beats) {
      if (!keep(sc.id, b.id)) continue;
      if (b.kind === "line" || b.kind === "narration") {
        if (b.take) { rows.push({ id: b.id, kind: b.kind === "line" ? "dialogue" : "narration", basis: "approved take, reused", published: 0, observed: 0, reused: true }); continue; }
        const n = spokenLen(b.text ?? "");
        rows.push({ id: b.id, kind: b.kind === "line" ? "dialogue" : "narration", basis: `${n} chars`, published: n * PUBLISHED.ttsPerChar, observed: n * OBSERVED.ttsPerChar });
      } else if (b.kind === "sfx" && b.sound) usedSounds.add(b.sound);
    }
    for (const bed of sc.beds) if (keep(sc.id)) usedSounds.add(bed.sound);
  }
  for (const id of usedSounds) {
    const s = ep.sounds.find((x) => x.id === id);
    if (!s) continue;
    if (s.provenance !== "elevenlabs") { rows.push({ id, kind: s.layer === "music" ? "music" : "sfx", basis: s.provenance === "local" ? "local sound design" : "reused asset", published: 0, observed: 0, reused: true }); continue; }
    if (s.layer === "music") { const sec = s.seconds ?? 60; rows.push({ id, kind: "music", basis: `${sec} s`, published: sec * PUBLISHED.musicPerSec, observed: sec * OBSERVED.musicPerSec }); continue; }
    const sec = s.seconds;
    rows.push({ id, kind: "sfx", basis: sec ? `${sec} s` : "auto length", published: sec ? sec * PUBLISHED.sfxPerSec : PUBLISHED.sfxPerGen, observed: (sec ?? AUTO_SFX) * OBSERVED.sfxPerSec });
  }
  const speechSec = rows.filter((r) => (r.kind === "dialogue" || r.kind === "narration") && !r.reused).reduce((n, r) => n + Number(r.basis.split(" ")[0]) / 15, 0);
  if (speechSec > 0) rows.push({ id: "stt", kind: "verify", basis: `speech-to-text, ${Math.round(speechSec)} s of new speech`, published: Math.ceil(speechSec * PUBLISHED.sttPerSec), observed: Math.ceil(speechSec * OBSERVED.sttPerSec) });
  const sum = (k: "published" | "observed", kinds?: EstimateRow["kind"][]) => Math.ceil(rows.filter((r) => !kinds || kinds.includes(r.kind)).reduce((n, r) => n + r[k], 0));
  const rt = opts.retake ?? { dialogue: 0.5, sfx: 0.3, music: 0.25 };
  const retake = (k: "published" | "observed") => Math.ceil(sum(k, ["dialogue", "narration"]) * rt.dialogue + sum(k, ["sfx"]) * rt.sfx + sum(k, ["music"]) * rt.music);
  return {
    rows,
    base: { published: sum("published"), observed: sum("observed") },
    retakes: { published: retake("published"), observed: retake("observed") },
    total: { published: sum("published") + retake("published"), observed: sum("observed") + retake("observed") },
  };
}
