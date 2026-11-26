// Local sound design: textures and actions synthesised with FFmpeg (noise, oscillators, envelopes, filters). No
// credits, fully reproducible (fixed seeds). Recorded as provenance "local" — never presented as ElevenLabs audio.
// Also builds each acoustic preset's impulse response for the reverb.
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ff, hash } from "./audio";
import { PRESETS } from "../../src/lib/cinema/presets";

const R = 48000;
const noise = (color: string, seed: number, d: number, a = 0.5) => `anoisesrc=d=${d}:c=${color}:r=${R}:a=${a}:seed=${seed}`;
const ev = (expr: string, d: number) => `aevalsrc='${expr}':s=${R}:d=${d}`;
const vol = (expr: string) => `volume='${expr}':eval=frame`;
/** stereo from two decorrelated mono chains */
const stereo = (l: string, r: string) => `${l}[l];${r}[r];[l][r]join=inputs=2:channel_layout=stereo[out0]`;
/** one mono chain placed in the centre */
const mono = (c: string) => `${c},pan=stereo|c0=c0|c1=c0[out0]`;
// a short decaying "step": a low thump plus grit, every `period` seconds while t < `until`
const steps = (period: number, until: number, seedSlot: number, low = 75) =>
  `lt(t,${until})*(0.8*sin(2*PI*${low}*mod(t,${period}))*exp(-mod(t,${period})*35)+0.45*(random(${seedSlot})*2-1)*exp(-mod(t,${period})*50))`;

export const RECIPES: Record<string, (d: number) => string> = {
  wind: (d) => stereo(`${noise("brown", 11, d)},lowpass=f=520,highpass=f=55,${vol("0.55+0.33*sin(2*PI*t/9)+0.12*sin(2*PI*t/3.7)")}`, `${noise("brown", 12, d)},lowpass=f=480,highpass=f=55,${vol("0.55+0.33*sin(2*PI*t/9+1.3)+0.12*sin(2*PI*t/4.1)")}`),
  gusts: (d) => stereo(`${noise("pink", 21, d)},bandpass=f=750:width_type=h:w=520,${vol("0.05+pow(max(0,sin(2*PI*t/11+0.5)),3)")}`, `${noise("pink", 22, d)},bandpass=f=680:width_type=h:w=500,${vol("0.05+pow(max(0,sin(2*PI*t/13+2)),3)")}`),
  flax: (d) => `${noise("white", 31, d, 0.4)},highpass=f=2600,lowpass=f=9000,${vol("0.12+0.55*pow(max(0,sin(2*PI*t*0.31)*sin(2*PI*t*0.83+1)),1.5)")}[n];` +
    `${ev("if(lt(random(0),0.0012),(random(1)*2-1)*0.7,0)", d)},highpass=f=3000[c];[n][c]amix=inputs=2:normalize=0,pan=stereo|c0=0.8*c0|c1=0.6*c0[out0]`,
  "city-far": (d) => stereo(`${noise("pink", 41, d)},bandpass=f=420:width_type=h:w=380,lowpass=f=1100,${vol("0.5+0.35*sin(2*PI*t/13)+0.15*sin(2*PI*t/2.9)")}`, `${noise("pink", 42, d)},bandpass=f=460:width_type=h:w=380,lowpass=f=1100,${vol("0.5+0.35*sin(2*PI*t/15+1)")}`),
  insects: (d) => stereo(ev("0.28*sin(2*PI*4300*t)*pow(abs(sin(2*PI*27*t)),14)*gt(sin(2*PI*0.9*t)+0.35,0)", d), ev("0.22*sin(2*PI*4700*t)*pow(abs(sin(2*PI*31*t)),14)*gt(sin(2*PI*0.7*t+2)+0.3,0)", d)),
  "roof-steps": (d) => mono(`${ev(steps(0.68, d - 0.4, 0), d)},highpass=f=40,lowpass=f=5000,volume=0.8`),
  "flax-aside": (d) => `${noise("white", 51, d, 0.5)},highpass=f=2200,lowpass=f=9000,${vol(`pow(sin(PI*t/${d}),2)`)}[n];` +
    `${ev(`if(lt(random(0),0.004),(random(1)*2-1)*sin(PI*t/${d}),0)`, d)},highpass=f=2500[c];[n][c]amix=inputs=2:normalize=0,pan=stereo|c0=c0|c1=0.85*c0[out0]`,
  cloth: (d) => mono(`${noise("pink", 61 + Math.round(d * 10), d, 0.5)},bandpass=f=1900:width_type=h:w=2600,${vol(`0.5*pow(sin(PI*t/${d}),1.5)`)}`),
  "room-tone": (d) => stereo(`${noise("brown", 71, d, 0.2)},lowpass=f=260`, `${noise("brown", 72, d, 0.2)},lowpass=f=260`),
  shutter: (d) => mono(`${ev("0.35*sin(2*PI*(230+90*t)*t+3*sin(2*PI*31*t))*exp(-2*t)*lt(t,1.15)+0.9*sin(2*PI*110*(t-1.15))*exp(-(t-1.15)*28)*gte(t,1.15)", d)},bandpass=f=700:width_type=h:w=1300`),
  "rope-drop": (d) => `${ev("0.9*(sin(2*PI*60*(t-0.1))*exp(-(t-0.1)*25)*gte(t,0.1)+0.7*sin(2*PI*55*(t-0.26))*exp(-(t-0.26)*25)*gte(t,0.26)+0.6*sin(2*PI*50*(t-0.42))*exp(-(t-0.42)*25)*gte(t,0.42))+0.25*sin(2*PI*(480+40*sin(2*PI*9*t))*t)*exp(-abs(t-2.2)*8)", d)}[a];` +
    `${noise("white", 81, d, 0.4)},bandpass=f=1400:width_type=h:w=1600,${vol("0.5*gte(t,0.4)*lt(t,2.4)*pow(abs(sin(2*PI*1.6*t)),2)")}[b];[a][b]amix=inputs=2:normalize=0,pan=stereo|c0=c0|c1=c0[out0]`,
  "rope-strain": (d) => `${ev("0.22*sin(2*PI*(520+70*sin(2*PI*6*t))*t)*exp(-mod(t,1.1)*4)", d)}[a];` +
    `${noise("white", 91, d, 0.4)},bandpass=f=1600:width_type=h:w=1800,${vol("0.55*pow(max(0,sin(2*PI*t*0.9)),4)")}[b];[a][b]amix=inputs=2:normalize=0,pan=stereo|c0=c0|c1=0.9*c0[out0]`,
  landing: (d) => mono(`${ev("(sin(2*PI*65*(t-0.15))*exp(-(t-0.15)*22)+0.5*(random(0)*2-1)*exp(-(t-0.15)*40))*gte(t,0.15)*0.9+(sin(2*PI*60*(t-0.8))*exp(-(t-0.8)*22)+0.5*(random(1)*2-1)*exp(-(t-0.8)*40))*gte(t,0.8)*0.8", d)},highpass=f=35,lowpass=f=4000`),
  "steps-away": (d) => mono(`${ev(`(${steps(0.55, d, 0, 80)})*exp(-t*0.38)`, d)},highpass=f=45,lowpass=f=2600`),
  "rope-in": (d) => `${noise("white", 101, d, 0.4)},bandpass=f=1250:width_type=h:w=1500,${vol("0.6*pow(max(0,sin(2*PI*t/0.6)),3)")}[a];${ev("0.12*sin(2*PI*610*t)*pow(max(0,sin(2*PI*t/0.6+1)),6)", d)}[b];[a][b]amix=inputs=2:normalize=0,pan=stereo|c0=c0|c1=c0[out0]`,
  thread: (d) => mono(`${noise("white", 111, d, 0.3)},bandpass=f=5200:width_type=h:w=6000,${vol("0.35*(exp(-pow((t-0.35)/0.09,2))+exp(-pow((t-1.1)/0.12,2))+0.7*exp(-pow((t-1.9)/0.1,2)))")}`),
};

/** Render a recipe (cached by recipe + length) and return the WAV path. */
export function renderRecipe(recipe: string, seconds: number, dir = ".data/cinema/local"): string {
  const make = RECIPES[recipe];
  if (!make) throw new Error(`unknown local recipe "${recipe}"`);
  mkdirSync(dir, { recursive: true });
  const graph = make(seconds);
  const out = join(dir, `${recipe}-${hash(`${graph}|${seconds}`)}.wav`);
  if (!existsSync(out)) ff(["-f", "lavfi", "-i", graph, "-t", String(seconds), "-ar", String(R), "-ac", "2", "-c:a", "pcm_f32le", out]);
  return out;
}

/** Cut a piece of an existing asset (e.g. a motif from the score) with short fades. */
export function cutFrom(src: string, start: number, seconds: number, dir = ".data/cinema/local"): string {
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `cut-${hash(`${src}|${start}|${seconds}`)}.wav`);
  if (!existsSync(out)) ff(["-ss", String(start), "-t", String(seconds), "-i", src, "-af", `aformat=sample_rates=${R}:channel_layouts=stereo,afade=t=in:d=0.4,afade=t=out:st=${seconds - 2.5}:d=2.5`, "-c:a", "pcm_f32le", out]);
  return out;
}

/** The impulse response for an acoustic preset: a decaying noise tail (damped), pre-delay and an optional slap echo. */
export function presetIR(id: string, dir = ".data/cinema/ir"): string {
  const p = PRESETS[id] ?? PRESETS.dry;
  mkdirSync(dir, { recursive: true });
  const pd = p.predelay / 1000, sl = p.slap / 1000, d = Math.max(0.3, p.decay + pd + 0.1);
  const tail = (slot: number) => `if(gte(t,${pd}),(random(${slot})*2-1)*exp(-6.9*(t-${pd})/${p.decay}),0)` + (sl ? `+0.6*gte(t,${sl})*exp(-(t-${sl})*90)*(random(${slot + 2})*2-1)` : "");
  const graph = `aevalsrc='${tail(0)}|${tail(1)}':s=${R}:d=${d},lowpass=f=${p.damp}[out0]`;
  const out = join(dir, `${p.id}-${hash(graph)}.wav`);
  if (!existsSync(out)) ff(["-f", "lavfi", "-i", graph, "-c:a", "pcm_f32le", out]);
  return out;
}
