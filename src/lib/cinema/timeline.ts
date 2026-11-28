// The timeline: every recording placed by calculation, never by assumption. Lines and narration play one after
// another — start = previous end + gap — using each file's measured duration. Effects may be anchored to a beat
// ("4.3.end" + offset); only those, and lines that declare an overlap, may sound at the same time as speech.
// Pure functions: the engine measures the files and passes their durations in; the tests use the same code.
import type { Beat, Bed, Episode, Layer } from "@/content/cinema/types";
import { DISTANCE, PRESETS, performanceGain } from "./presets";

export interface Clip {
  id: string;
  layer: Layer;
  /** asset key: beat id for lines/narration, sound id for effects and beds */
  asset: string;
  beat?: string;
  bed?: string;
  scene: string;
  speaker?: string;
  start: number;
  end: number;
  /** seconds to read from the source (loops repeat it) */
  duration: number;
  gain: number;
  pan: number;
  fadeIn: number;
  fadeOut: number;
  loop: boolean;
  skip: number;
  duck: boolean;
  lowpass: number;
  wet: number;
  preset: string;
  voiceFx?: "divine";
}

export interface Timeline { id: string; version: number; duration: number; clips: Clip[]; scenes: { id: string; title: string; ref: string; t: number; end: number }[] }

/** default pause after a beat when the script doesn't say */
export const DEFAULT_GAP: Record<Beat["kind"], number> = { line: 0.5, narration: 0.7, sfx: 0.25, silence: 0 };
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export const layerOf = (ep: Episode, b: Beat): Layer =>
  b.kind === "line" ? "dialogue" : b.kind === "narration" ? "narrator" : (ep.sounds.find((s) => s.id === b.sound)?.layer ?? "sfx");
export const assetOf = (b: Beat) => (b.kind === "sfx" ? b.sound! : b.id);

/** Build the timeline. `dur(asset)` returns a measured duration in seconds (undefined = missing). */
export function buildTimeline(ep: Episode, dur: (asset: string) => number | undefined): { timeline: Timeline; problems: string[] } {
  const problems: string[] = [];
  const clips: Clip[] = [];
  const at = new Map<string, { start: number; end: number }>();
  const scenes: Timeline["scenes"] = [];
  const firstLead = Math.max(0, ...ep.scenes[0]?.beds.filter((b) => !b.from).map((b) => b.lead ?? 0) ?? [0]);
  let cursor = firstLead;
  for (const sc of ep.scenes) {
    const preset = PRESETS[sc.preset] ?? PRESETS.dry;
    if (!PRESETS[sc.preset]) problems.push(`scene ${sc.id}: unknown preset "${sc.preset}"`);
    const sceneStart = cursor;
    for (const b of sc.beats) {
      const full = b.kind === "silence" ? (b.seconds ?? 0) : dur(assetOf(b));
      // an effect may be cut short (`seconds`), fading out over its last 1.5 s
      const cut = b.kind === "sfx" && b.seconds !== undefined && full !== undefined && b.seconds < full;
      const d = cut ? b.seconds : full;
      if (d === undefined || !Number.isFinite(d) || d < 0) { problems.push(`beat ${b.id}: missing or invalid duration for "${assetOf(b)}"`); at.set(b.id, { start: cursor, end: cursor }); continue; }
      let start: number;
      if (b.at) {
        const m = /^(.+)\.(start|end)$/.exec(b.at);
        const anchor = m && at.get(m[1]);
        if (!m || !anchor) { problems.push(`beat ${b.id}: anchor "${b.at}" is not an earlier beat`); start = cursor; }
        else start = (m[2] === "start" ? anchor.start : anchor.end) + (b.offset ?? 0);
      } else {
        start = cursor - (b.overlap ?? 0);
      }
      const end = start + d;
      at.set(b.id, { start, end });
      // sequential beats move the cursor; an anchored line or narration also holds back what follows, so speech
      // placed against an effect can never be talked over by the next line
      if (!b.at) cursor = end + (b.gap ?? DEFAULT_GAP[b.kind]);
      else if (b.kind === "line" || b.kind === "narration") cursor = Math.max(cursor, end + (b.gap ?? DEFAULT_GAP[b.kind]));
      if (b.kind === "silence") continue;
      const dist = DISTANCE[b.distance ?? (b.kind === "narration" ? "intimate" : "near")];
      if (b.space && !PRESETS[b.space]) problems.push(`beat ${b.id}: unknown space "${b.space}"`);
      const space = (b.space && PRESETS[b.space]) || preset;
      const layer = layerOf(ep, b);
      const speech = b.kind === "line" || b.kind === "narration";
      clips.push({
        id: `c-${b.id}`, layer, asset: assetOf(b), beat: b.id, scene: sc.id, speaker: b.who,
        start: r3(start), end: r3(end), duration: r3(d),
        gain: r3((b.gain ?? 0) + dist.gain + (b.kind === "line" ? performanceGain(b) : 0)),
        pan: Math.max(-0.35, Math.min(0.35, b.pan ?? 0)),
        fadeIn: speech ? 0.012 : 0.02, fadeOut: speech ? 0.06 : cut ? 1.5 : 0.25, loop: false, skip: 0, duck: false,
        lowpass: dist.lowpass, wet: r3(Math.min(0.6, space.wet * dist.wetMul * (b.kind === "narration" ? 0.5 : 1))), preset: space.id,
        ...(b.voiceFx ? { voiceFx: b.voiceFx } : {}),
      });
    }
    // the scene ends when its last sound ends (anchored effects included)
    const sceneEnd = Math.max(sceneStart, ...sc.beats.map((b) => at.get(b.id)?.end ?? 0));
    scenes.push({ id: sc.id, title: sc.title, ref: sc.ref, t: r3(sceneStart), end: r3(sceneEnd) });
    for (const bed of sc.beds) {
      const from = bedTime(bed.from, "start", sceneStart, at, problems, bed), to = bedTime(bed.to, "end", sceneEnd, at, problems, bed);
      const start = Math.max(0, from - (bed.lead ?? 0));
      let end = to + (bed.tail ?? 0);
      const src = dur(bed.sound);
      if (src === undefined) { problems.push(`bed ${bed.id}: missing duration for "${bed.sound}"`); continue; }
      if (!bed.loop) end = Math.min(end, start + src - (bed.skip ?? 0));
      if (end <= start) { problems.push(`bed ${bed.id}: ends before it starts`); continue; }
      clips.push({
        id: `b-${bed.id}`, layer: bed.layer, asset: bed.sound, bed: bed.id, scene: sc.id, start: r3(start), end: r3(end), duration: r3(end - start),
        gain: bed.gain, pan: Math.max(-0.5, Math.min(0.5, bed.pan ?? 0)), fadeIn: bed.fadeIn ?? 1, fadeOut: bed.fadeOut ?? 1.5,
        loop: !!bed.loop, skip: bed.skip ?? 0, duck: !!bed.duck, lowpass: 20000, wet: bed.layer === "music" ? 0 : r3(preset.wet * 0.5), preset: preset.id,
      });
    }
  }
  const duration = r3(Math.max(cursor, ...clips.map((c) => c.end)));
  clips.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  return { timeline: { id: ep.id, version: ep.version, duration, clips, scenes }, problems };
}

function bedTime(anchor: string | undefined, edge: "start" | "end", fallback: number, at: Map<string, { start: number; end: number }>, problems: string[], bed: Bed) {
  if (!anchor) return fallback;
  const hit = at.get(anchor);
  if (!hit) { problems.push(`bed ${bed.id}: anchor beat "${anchor}" not found`); return fallback; }
  return edge === "start" ? hit.start : hit.end;
}

export interface Finding { level: "error" | "flag"; code: string; message: string }

/** Check a built timeline before rendering. Any error fails the render; flags go to the report for review. */
export function validateTimeline(ep: Episode, t: Timeline, opts: { expectedLength?: (beatId: string) => number | undefined } = {}): Finding[] {
  const out: Finding[] = [];
  const beats = ep.scenes.flatMap((s) => s.beats);
  const order = new Map(beats.map((b, i) => [b.id, i]));
  const byBeat = new Map(t.clips.filter((c) => c.beat).map((c) => [c.beat!, c]));
  for (const c of t.clips) {
    if (!Number.isFinite(c.start) || !Number.isFinite(c.end) || c.start < 0 || c.end < c.start) out.push({ level: "error", code: "bad-time", message: `${c.id}: invalid time ${c.start}–${c.end}` });
    if (c.beat && !order.has(c.beat)) out.push({ level: "error", code: "orphan-clip", message: `${c.id}: no beat "${c.beat}" in the script` });
  }
  for (const b of beats) if (b.kind !== "silence" && !byBeat.has(b.id)) out.push({ level: "error", code: "missing-clip", message: `beat ${b.id} has no clip` });
  // speech never overlaps unless written in
  const speech = t.clips.filter((c) => c.layer === "dialogue" || c.layer === "narrator").sort((a, b) => a.start - b.start);
  for (let i = 1; i < speech.length; i++) {
    const a = speech[i - 1], b = speech[i];
    const allowed = beats.find((x) => x.id === b.beat)?.overlap ?? 0;
    if (b.start < a.end - allowed - 0.005) out.push({ level: "error", code: "overlap", message: `${b.beat} starts ${(a.end - b.start).toFixed(2)} s before ${a.beat} ends` });
    if ((order.get(b.beat!) ?? 0) < (order.get(a.beat!) ?? 0)) out.push({ level: "error", code: "order", message: `${b.beat} plays before ${a.beat} but comes after it in the script` });
    const gap = b.start - a.end;
    const written = beats.some((x) => x.kind === "silence" && (order.get(x.id) ?? -1) > (order.get(a.beat!) ?? 0) && (order.get(x.id) ?? 99999) < (order.get(b.beat!) ?? 0)) || (beats.find((x) => x.id === a.beat)?.gap ?? 0) >= gap - 0.01;
    // a pause filled by an effect is storytelling, not dead air
    const filled = t.clips.some((c) => c.layer !== "dialogue" && c.layer !== "narrator" && !c.bed && c.start < b.start && c.end > a.end);
    if (gap > 3.5 && !written && !filled) out.push({ level: "flag", code: "long-silence", message: `${gap.toFixed(1)} s without speech between ${a.beat} and ${b.beat} (not written in the script)` });
  }
  // recordings much shorter or longer than their words suggest (truncation, run-ons, spoken tags)
  for (const c of speech) {
    const want = opts.expectedLength?.(c.beat!);
    if (want && (c.duration < want * 0.6 || c.duration > want * 1.7)) out.push({ level: "flag", code: "length", message: `${c.beat}: ${c.duration.toFixed(1)} s, expected about ${want.toFixed(1)} s` });
  }
  // music must sit under speech
  for (const m of t.clips.filter((c) => c.layer === "music" && !c.duck && c.gain > -18)) {
    if (speech.some((s) => s.start < m.end && s.end > m.start)) out.push({ level: "flag", code: "music-loud", message: `${m.id} at ${m.gain} dB plays under dialogue without ducking` });
  }
  return out;
}

/** about how long a line should take (≈ 15 characters a second, tags not spoken) */
export const expectedSeconds = (text: string) => text.replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim().length / 15;

/** the spoken lines of a built timeline, for the player: who, a short snippet without delivery tags, start and end */
export function segmentsOf(ep: Episode, t: Timeline, name: (castKey: string) => string) {
  const beats = new Map(ep.scenes.flatMap((s) => s.beats.map((b) => [b.id, b] as const)));
  return t.clips.filter((c) => c.layer === "dialogue" || c.layer === "narrator").sort((a, b) => a.start - b.start).map((c) => {
    const b = beats.get(c.beat!)!;
    const words = (b.text ?? "").replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
    const text = b.take && b.textStatus === "unverified-transcript" && words.startsWith("(") ? "" : words.length > 90 ? `${words.slice(0, 88).replace(/\s\S*$/, "")}…` : words;
    return { t: c.start, end: c.end, who: name(b.who ?? ""), text, scene: c.scene };
  });
}
