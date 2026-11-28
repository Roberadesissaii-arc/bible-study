// Bible Cinema: script validation, registries, timeline maths, caching, the spending ledger and the paid-call guard.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { EPISODES, episodeFor } from "@/content/cinema";
import { JOS_2 } from "@/content/cinema/jos-2";
import type { Episode } from "@/content/cinema/types";
import { CAST, KNOWN_PEOPLE_COLLISIONS, PEOPLE_PINS, voiceEntry } from "@/content/cast";
import { PRONOUNCE, forVoice } from "@/content/pronounce";
import { buildTimeline, validateTimeline } from "@/lib/cinema/timeline";
import { isExact, validateEpisode } from "@/lib/cinema/validate";
import { estimate } from "@/lib/cinema/estimate";
import { performanceGain } from "@/lib/cinema/presets";
import { narratorFor } from "../server/voice";
import { verseReader, assetKey } from "../scripts/cinema/assets";
import { Ledger } from "../scripts/cinema/ledger";
import { paidCall, assertPaidAllowed, PaidCallRefused, type Approval } from "../scripts/cinema/eleven";
import { duckExpr, speechSpans } from "../scripts/cinema/mix";

const verse = verseReader();
const errors = <T extends { level: string }>(fs: T[]) => fs.filter((f) => f.level === "error");

describe("cinema scripts", () => {
  for (const ep of EPISODES) it(`${ep.id} passes every script check`, () => {
    expect(errors(validateEpisode(ep, verse))).toEqual([]);
  });
  it("exact Scripture check catches a changed, missing, added or reordered word", () => {
    const ok = "Truly the LORD has delivered all the land into our hands.";
    expect(isExact(ok, "JOS 2:24", verse)).toBe(true);
    expect(isExact("Truly the LORD has given all the land into our hands.", "JOS 2:24", verse)).toBe(false);
    expect(isExact("Truly the LORD has delivered the land into our hands.", "JOS 2:24", verse)).toBe(false);
    expect(isExact("Truly the LORD has surely delivered all the land into our hands.", "JOS 2:24", verse)).toBe(false);
    expect(isExact("Truly the LORD has delivered all the land into hands our.", "JOS 2:24", verse)).toBe(false);
    expect(isExact("[firm] Truly the LORD has delivered all the land into our hands.", "JOS 2:24", verse)).toBe(true);
  });
  it("refuses unverified words as exact Scripture, long tags, and unexplained inventions", () => {
    const bad: Episode = structuredClone(JOS_2);
    const s4 = bad.scenes.find((s) => s.id === "s4")!;
    s4.beats.find((b) => b.id === "4.6")!.cls = "scripture-exact";
    s4.beats.find((b) => b.id === "4.4")!.text = "[startled, whispering very quietly to himself] Whoâ€™s there?";
    delete s4.beats.find((b) => b.id === "4.5")!.why;
    const codes = errors(validateEpisode(bad, verse)).map((f) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["exact-unverified", "tag", "why"]));
  });
  it("every exact line in Joshua 2 has a reference, and the episode keeps its key statements word for word", () => {
    const beats = JOS_2.scenes.flatMap((s) => s.beats);
    for (const b of beats.filter((x) => x.cls === "scripture-exact")) expect(b.ref, b.id).toBeTruthy();
    const exact = (ref: string) => beats.filter((b) => b.cls === "scripture-exact" && b.ref === ref).length;
    for (const ref of ["JOS 2:19", "JOS 2:20", "JOS 2:24"]) expect(exact(ref), ref).toBeGreaterThan(0);
  });
  it("finds the episode for a chapter, never the reference remix", () => {
    expect(episodeFor("JOS", 2)?.id).toBe("JOS-2");
    expect(episodeFor("JOS", 3)).toBeUndefined();
  });
});

describe("voice registry", () => {
  it("has unique ids and every entry names a provider voice", () => {
    expect(new Set(CAST.map((c) => c.id)).size).toBe(CAST.length);
    for (const c of CAST) expect(c.voiceId, c.id).toMatch(/^[A-Za-z0-9]{20}$/);
  });
  it("keeps the approved reference voices for Rahab and the spy", () => {
    expect(voiceEntry("rahab@cinema")).toMatchObject({ voiceId: "HBDoL4wkcalemIO0nUAu", status: "approved" });
    expect(voiceEntry("support:spy-a")).toMatchObject({ voiceId: "kTSNDDkx34wKsrujmdm1", status: "approved" });
  });
  it("pins the People voices it touches â€” a change on the People page is caught, not silent", () => {
    for (const [id, voice] of Object.entries(PEOPLE_PINS)) expect(narratorFor(`person:${id}`).voice, id).toBe(voice);
    expect(voiceEntry("joshua")?.voiceId).toBe(PEOPLE_PINS.joshua);
  });
  it("lists the known People collisions without fixing them", () => {
    for (const [a, b] of KNOWN_PEOPLE_COLLISIONS) expect(narratorFor(`person:${a}`).voice).toBe(narratorFor(`person:${b}`).voice);
  });
  it("no two characters in an episode share a voice", () => {
    for (const ep of EPISODES) { const ids = Object.values(ep.cast).map((k) => voiceEntry(k)!.voiceId); expect(new Set(ids).size, ep.id).toBe(ids.length); }
  });
});

describe("pronunciation registry", () => {
  it("respells only what is sent to the voice, and leaves tags alone", () => {
    expect(forVoice("[low] At Shittim, east of the Jordan")).toBe("[low] At Shih-teem, east of the Jordan");
    expect(forVoice("Joshua the son of Nun")).toBe("Joshua the son of Noon");
    expect(forVoice("a nun")).toBe("a nun");
  });
  it("has one entry per term", () => { expect(new Set(PRONOUNCE.map((p) => p.term)).size).toBe(PRONOUNCE.length); });
});

/* â”€â”€ timeline â”€â”€ */
const tiny = (beats: Episode["scenes"][number]["beats"], beds: Episode["scenes"][number]["beds"] = []): Episode => ({
  ...JOS_2, id: "T", cast: { a: "support:spy-a", b: "rahab@cinema" }, sounds: [{ id: "fx", layer: "sfx", provenance: "local", recipe: "cloth", cls: "atmosphere" }, { id: "mus", layer: "music", provenance: "local", recipe: "wind", cls: "atmosphere" }],
  scenes: [{ id: "s", title: "S", ref: "JOS 2:1", purpose: "", preset: "small-house", beds, beats }],
});
const lens: Record<string, number> = { "1": 2, "2": 3, "3": 1.5, fx: 1, mus: 30 };

describe("timeline", () => {
  it("plays lines one after another from measured durations", () => {
    const ep = tiny([
      { id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-", gap: 0.5 },
      { id: "2", kind: "line", who: "b", text: "y", cls: "dramatized", why: "-", gap: 1 },
      { id: "3", kind: "line", who: "a", text: "z", cls: "dramatized", why: "-" },
    ]);
    const { timeline, problems } = buildTimeline(ep, (a) => lens[a]);
    expect(problems).toEqual([]);
    const c = (id: string) => timeline.clips.find((x) => x.beat === id)!;
    expect([c("1").start, c("2").start, c("3").start]).toEqual([0, 2.5, 6.5]);
    expect(errors(validateTimeline(ep, timeline))).toEqual([]);
  });
  it("never lets dialogue start together: an overlap is an error unless written in", () => {
    const ep = tiny([{ id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-" }, { id: "2", kind: "line", who: "b", text: "y", cls: "dramatized", why: "-" }]);
    const { timeline } = buildTimeline(ep, (a) => lens[a]);
    timeline.clips.find((x) => x.beat === "2")!.start = 0; // as if both started at once
    expect(validateTimeline(ep, timeline).map((f) => f.code)).toContain("overlap");
    const written = tiny([{ id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-" }, { id: "2", kind: "line", who: "b", text: "y", cls: "dramatized", why: "-", overlap: 0.4 }]);
    const t2 = buildTimeline(written, (a) => lens[a]).timeline;
    expect(t2.clips.find((x) => x.beat === "2")!.start).toBeCloseTo(2.1);
    expect(errors(validateTimeline(written, t2))).toEqual([]);
  });
  it("places anchored effects against their beat and reports missing assets", () => {
    const ep = tiny([{ id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-" }, { id: "e", kind: "sfx", sound: "fx", at: "1.end", offset: -0.3, cls: "atmosphere" }]);
    expect(buildTimeline(ep, (a) => lens[a]).timeline.clips.find((x) => x.beat === "e")!.start).toBeCloseTo(1.7);
    expect(buildTimeline(ep, () => undefined).problems.join()).toMatch(/missing or invalid duration/);
  });
  it("flags unwritten dead air and loud undducked music", () => {
    const ep = tiny([{ id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-", gap: 5 }, { id: "2", kind: "line", who: "b", text: "y", cls: "dramatized", why: "-" }], [{ id: "m", layer: "music", sound: "mus", gain: -10 }]);
    const t = buildTimeline(ep, (a) => lens[a]).timeline;
    expect(validateTimeline(ep, t).map((f) => f.code)).toEqual(expect.arrayContaining(["music-loud"]));
    const loose = tiny([{ id: "1", kind: "line", who: "a", text: "x", cls: "dramatized", why: "-" }, { id: "2", kind: "line", who: "b", text: "y", cls: "dramatized", why: "-", overlap: -5 }]);
    expect(validateTimeline(loose, buildTimeline(loose, (a) => lens[a]).timeline).map((f) => f.code)).toContain("long-silence");
  });
  it("keeps whispers quieter and shouts louder after loudness matching", () => {
    expect(performanceGain({ text: "[whisper] go" })).toBeLessThan(-3);
    expect(performanceGain({ text: "[barking] move" })).toBeGreaterThan(1);
    expect(performanceGain({ text: "hello" })).toBe(0);
  });
  it("ducks under speech with ramps, bridging short pauses", () => {
    const spans = speechSpans([{ layer: "dialogue", start: 1, end: 3 }, { layer: "narrator", start: 3.5, end: 5 }, { layer: "dialogue", start: 9, end: 10 }] as never, 1.2);
    expect(spans).toEqual([[1, 5], [9, 10]]);
    expect(duckExpr(spans, 6, 0.2, 0.6)).toMatch(/^pow\(10,-6\*max\(/);
    expect(duckExpr([], 6, 0.2, 0.6)).toBe("1");
  });
  it("the reference remix reproduces the approved sample's placement", () => {
    const ref = EPISODES.find((e) => e.id === "JOS-2-REF")!;
    const d: Record<string, number> = { "r.1": 14.4, "r.2": 4.56, "r.3": 13.2, "r.4": 8.72 };
    const { timeline } = buildTimeline(ref, (a) => d[a] ?? ref.sounds.find((s) => s.id === a)?.seconds ?? 25);
    expect(["r.1", "r.2", "r.3", "r.4"].map((id) => timeline.clips.find((c) => c.beat === id)!.start)).toEqual([4.2, 20.1, 26.1, 41]);
    expect(timeline.duration).toBeCloseTo(56.04, 2);
  });
});

describe("asset cache keys", () => {
  const base = { provider: "elevenlabs", model: "eleven_v4", voiceId: "v", text: "Go.", settings: { stability: 0.3 }, pronunciation: "p1" };
  it("are stable, and change when anything that changes the audio changes", () => {
    expect(assetKey(base)).toBe(assetKey({ ...base }));
    for (const patch of [{ model: "eleven_v3" }, { voiceId: "w" }, { text: "Go!" }, { settings: { stability: 0.4 } }, { pronunciation: "p2" }, { seed: 3 }, { context: "prev" }, { version: 2 }])
      expect(assetKey({ ...base, ...patch }), JSON.stringify(patch)).not.toBe(assetKey(base));
  });
});

describe("estimates", () => {
  it("cost nothing for reused takes and local sound design", () => {
    const ref = EPISODES.find((e) => e.id === "JOS-2-REF")!;
    expect(estimate(ref).total).toEqual({ published: 0, observed: 0 });
  });
  it("give a published ceiling above the observed figure for the Gate 2 scene", () => {
    const e = estimate(JOS_2, (s) => s === "s3");
    expect(e.total.published).toBeGreaterThan(e.total.observed);
    expect(e.rows.every((r) => r.published >= 0)).toBe(true);
  });
});

/* â”€â”€ spending ledger and the paid-call guard â”€â”€ */
let dir = "";
const fresh = () => { dir = mkdtempSync(join(tmpdir(), "ledger-")); return new Ledger(join(dir, "ledger.json"), () => new Date("2026-11-27T12:00:00Z")); };
afterEach(() => { if (dir) rmSync(dir, { recursive: true, force: true }); dir = ""; });

describe("spending ledger", () => {
  it("refuses a job without an approved budget, and stops before a cap is crossed", () => {
    const l = fresh();
    expect(() => l.reserve({ job: "j", episode: "E", asset: "a", kind: "tts", estimate: 10 })).toThrow(/no approved budget/);
    l.setBudget("j", 100);
    l.reserve({ job: "j", episode: "E", asset: "a", kind: "tts", estimate: 60 });
    expect(() => l.reserve({ job: "j", episode: "E", asset: "b", kind: "tts", estimate: 50 })).toThrow(/budget/);
  });
  it("counts every job against the account's period allowance and keeps the floor untouched", () => {
    const l = fresh();
    l.setBudget("a", 30_000); l.setBudget("b", 30_000); l.setOutsideSpend(1_416);
    l.reserve({ job: "a", episode: "E", asset: "x", kind: "music", estimate: 20_000 });
    expect(() => l.reserve({ job: "b", episode: "E", asset: "y", kind: "music", estimate: 17_000 })).toThrow(/account/);
    expect(l.summary().period).toBe("2026-11-26");
  });
  it("starts a new period at periodStart, so spending before a mid-month top-up stays in the old one", () => {
    const l = fresh(); l.setBudget("j", 9_000);
    l.reserve({ job: "j", episode: "E", asset: "a", kind: "music", estimate: 8_000 });
    const f = join(dir, "ledger.json"), data = JSON.parse(readFileSync(f, "utf8"));
    data.periodLimit = 10_000; data.periodStart = "2026-11-27T11:00:00Z"; data.entries[0].at = "2026-11-27T10:00:00Z";
    writeFileSync(f, JSON.stringify(data));
    expect(l.summary().period).toBe("2026-11-27T11:00:00Z");
    expect(l.summary().committed).toBe(0);
    l.setBudget("k", 9_000);
    l.reserve({ job: "k", episode: "E", asset: "b", kind: "music", estimate: 7_900 });
    expect(() => l.reserve({ job: "k", episode: "E", asset: "c", kind: "tts", estimate: 200 })).toThrow(/account/);
  });
  it("settles actual cost, frees released requests and counts uncertain ones as spent", () => {
    const l = fresh(); l.setBudget("j", 100);
    const a = l.reserve({ job: "j", episode: "E", asset: "a", kind: "tts", estimate: 40 });
    const b = l.reserve({ job: "j", episode: "E", asset: "b", kind: "tts", estimate: 40 });
    l.settle(a.id, 12); l.release(b.id, "refused 400");
    const c = l.reserve({ job: "j", episode: "E", asset: "c", kind: "tts", estimate: 30 });
    l.uncertain(c.id, "timeout");
    expect(l.summary("j").job).toEqual({ budget: 100, committed: 42 });
    expect(l.summary().uncertain).toBe(1);
  });
});

describe("paid-call guard", () => {
  const approval: Approval = { gate: 2, episode: "JOS-2", job: "jos2-sample", scope: "scene 3 sample", cap: 100, by: "owner", at: "2026-12-01", paid: true };
  const req = { job: "jos2-sample", episode: "JOS-2", asset: "3.8", kind: "tts" as const, estimate: 20, url: "https://example.invalid", init: { method: "POST" } };
  it("refuses during Gate 1: no switch, or no recorded approval â€” and never calls the network", async () => {
    let called = 0;
    const f = (async () => { called++; return new Response("x"); }) as typeof fetch;
    expect(() => assertPaidAllowed("jos2-sample", {}, [approval])).toThrow(PaidCallRefused);
    await expect(paidCall(req, { fetch: f, env: { CINEMA_ALLOW_PAID: "1" }, approvals: [], ledger: fresh() })).rejects.toThrow(/no Gate 2\/3 approval/);
    expect(called).toBe(0);
  });
  it("settles the actual cost from the response", async () => {
    const l = fresh(); l.setBudget("jos2-sample", 100);
    const f = (async () => new Response(new Uint8Array(300), { headers: { "character-cost": "8" } })) as typeof fetch;
    const r = await paidCall(req, { fetch: f, env: { CINEMA_ALLOW_PAID: "1" }, approvals: [approval], ledger: l });
    expect(r.cost).toBe(8);
    expect(l.summary("jos2-sample").job?.committed).toBe(8);
  });
  it("never retries a request that may have been charged", async () => {
    const l = fresh(); l.setBudget("jos2-sample", 100);
    let calls = 0;
    const f = (async () => { calls++; throw new Error("socket hang up"); }) as typeof fetch;
    await expect(paidCall(req, { fetch: f, env: { CINEMA_ALLOW_PAID: "1" }, approvals: [approval], ledger: l })).rejects.toThrow(/uncertain/);
    expect(calls).toBe(1);
    expect(l.summary().uncertain).toBe(1);
    const f5 = (async () => { calls++; return new Response("oops", { status: 503 }); }) as typeof fetch;
    await expect(paidCall(req, { fetch: f5, env: { CINEMA_ALLOW_PAID: "1" }, approvals: [approval], ledger: l })).rejects.toThrow(/uncertain/);
    expect(calls).toBe(2);
  });
  it("retries a rate-limit refusal once (never charged), and releases a refused request", async () => {
    const l = fresh(); l.setBudget("jos2-sample", 100);
    const replies = [new Response("rate limited", { status: 429 }), new Response("bad", { status: 400 })];
    let calls = 0;
    const f = (async () => replies[calls++]) as typeof fetch;
    await expect(paidCall(req, { fetch: f, env: { CINEMA_ALLOW_PAID: "1" }, approvals: [approval], ledger: l, wait: async () => {} })).rejects.toThrow(/refused/);
    expect(calls).toBe(2);
    expect(l.summary("jos2-sample").job?.committed).toBe(0);
  });
});
