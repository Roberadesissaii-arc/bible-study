// Background music under Scripture Audio (Reading settings → Background music). One soft pad
// (public/sounds/scripture-bed.mp3, made by scripts/scripture-bed.py, mastered 20 dB under the narration) played on
// two decks: a few seconds before one deck ends the other starts from the top and they crossfade, so a chapter of
// any length never hears an end. Each chapter starts at a different point. Volumes and fades go through Web Audio
// gain (iPhone ignores an audio element's volume); the decks are kept for the whole visit so a later start, such as
// the next chapter playing on by itself, is still allowed.
const SRC = "/sounds/scripture-bed.mp3", FADE_IN = 3, FADE_OUT = 1.2, CROSS = 6;

type Deck = { el: HTMLAudioElement; gain: GainNode | null };
let ctx: AudioContext | null = null, decks: Deck[] = [], cur = 0, timer: number | undefined, on = false, stopAt: number | undefined;

function setup() {
  if (decks.length) return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  try { ctx = AC ? new AC() : null; } catch { ctx = null; }
  decks = [0, 1].map(() => {
    const el = new Audio(SRC);
    el.preload = "auto"; el.crossOrigin = "anonymous";
    let gain: GainNode | null = null;
    if (ctx) { try { gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination); } catch { gain = null; } }
    if (!gain) el.volume = 0;
    return { el, gain };
  });
}
/** move a deck's level to v over s seconds */
function ramp(d: Deck, v: number, s: number) {
  if (d.gain && ctx) { const g = d.gain.gain, now = ctx.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(v, now + s); return; }
  const from = d.el.volume, t0 = performance.now();
  const step = () => { const k = Math.min(1, (performance.now() - t0) / (s * 1000)); d.el.volume = from + (v - from) * k; if (k < 1) requestAnimationFrame(step); };
  step();
}
/** near the end of the playing deck, start the other from the top and crossfade */
function watch() {
  window.clearInterval(timer);
  timer = window.setInterval(() => {
    const a = decks[cur];
    if (!on || !a || !a.el.duration || a.el.duration - a.el.currentTime > CROSS) return;
    const b = decks[1 - cur];
    b.el.currentTime = 0; void b.el.play().catch(() => {});
    ramp(b, 1, CROSS); ramp(a, 0, CROSS);
    cur = 1 - cur;
    window.setTimeout(() => { if (decks[1 - cur] === a) a.el.pause(); }, CROSS * 1000 + 200);
  }, 500);
}

/** start (or keep) the music; call it from the play button's click so phones allow it. `fresh`: a new chapter,
 *  so the music starts at a new point instead of carrying on where it was paused */
export function startBed(fresh = false) {
  setup();
  window.clearTimeout(stopAt);
  void ctx?.resume().catch(() => {});
  const d = decks[cur];
  if (!on) {
    on = true;
    if (d.el.paused) {
      // a different point each time, well before the end
      const len = d.el.duration || 240;
      if (fresh || d.el.currentTime === 0 || d.el.ended) d.el.currentTime = Math.random() * Math.max(0, len - 60);
      void d.el.play().catch(() => {});
    }
    ramp(d, 1, FADE_IN);
    watch();
  }
}
/** fade out and pause */
export function stopBed() {
  if (!on) return;
  on = false;
  window.clearInterval(timer);
  for (const d of decks) ramp(d, 0, FADE_OUT);
  window.clearTimeout(stopAt);
  stopAt = window.setTimeout(() => { for (const d of decks) d.el.pause(); }, FADE_OUT * 1000 + 150);
}
