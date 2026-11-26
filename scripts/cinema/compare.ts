// Objective comparison of a remix with an approved reference mix: where each performance sits (cross-correlation),
// loudness over time, tonal balance per band, and the headline measurements. It measures; it does not listen.
import { duration, loudness, loudnessCurve, pcm } from "./audio";

const env = (x: Float32Array, hop: number) => { const n = Math.floor(x.length / hop), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = i * hop; k < (i + 1) * hop; k++) s += x[k] * x[k]; e[i] = Math.sqrt(s / hop); } return e; };
const ncc = (a: Float32Array, b: Float32Array, lag: number) => { let s = 0, aa = 0, bb = 0; for (let i = 0; i < b.length; i++) { const x = a[i + lag] ?? 0; s += x * b[i]; aa += x * x; bb += b[i] * b[i]; } return s / Math.sqrt(aa * bb + 1e-12); };

/** where a recording starts inside a mix (seconds) and how well it matches (0–1) */
export function locate(mix: string, part: string, rate = 8000): { start: number; corr: number } {
  const m = pcm(mix, rate), p = pcm(part, rate), hop = rate / 100;
  const em = env(m, hop), ep = env(p, hop);
  let best = -1, at = 0;
  for (let l = 0; l + ep.length / 2 <= em.length; l++) { const c = ncc(em, ep, l); if (c > best) { best = c; at = l; } }
  return { start: Math.round(((at * hop) / rate) * 100) / 100, corr: Math.round(best * 1000) / 1000 };
}

const BANDS: [string, string][] = [["low (<150 Hz)", "lowpass=f=150"], ["low-mid (150–600)", "highpass=f=150,lowpass=f=600"], ["mid (600–4k)", "highpass=f=600,lowpass=f=4000"], ["high (>4 kHz)", "highpass=f=4000"]];

export function compare(remix: string, reference: string, parts: { id: string; file: string; plannedStart: number }[]) {
  const a = loudness(remix), b = loudness(reference);
  const ca = loudnessCurve(remix), cb = loudnessCurve(reference);
  const n = Math.min(ca.length, cb.length);
  const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
  const xa = ca.slice(0, n), xb = cb.slice(0, n), ma = mean(xa), mb = mean(xb);
  const corr = xa.reduce((s, v, i) => s + (v - ma) * (xb[i] - mb), 0) / Math.sqrt(xa.reduce((s, v) => s + (v - ma) ** 2, 0) * xb.reduce((s, v) => s + (v - mb) ** 2, 0));
  const mad = mean(xa.map((v, i) => Math.abs(v - xb[i])));
  return {
    headline: { remix: { duration: duration(remix), ...a }, reference: { duration: duration(reference), ...b } },
    curve: { seconds: n, correlation: Math.round(corr * 1000) / 1000, meanAbsDiffLU: Math.round(mad * 10) / 10, remix: xa, reference: xb },
    bands: BANDS.map(([name, f]) => ({ band: name, remix: loudness(remix, f).I, reference: loudness(reference, f).I })),
    placement: parts.map((p) => {
      const inRemix = locate(remix, p.file), inRef = locate(reference, p.file);
      return { id: p.id, planned: p.plannedStart, remix: inRemix.start, reference: inRef.start, deltaS: Math.round((inRemix.start - inRef.start) * 100) / 100, corrRemix: inRemix.corr, corrRef: inRef.corr };
    }),
  };
}
