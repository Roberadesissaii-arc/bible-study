// Audit F05: a scheduled teaching locks and opens by the server's clock, a recording that can't play says so, and a view
// is counted only once the audio has really started.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TEACHING_OPENS } from "@/content/teaching-schedule";
import { _resetScheduleForTests, isOpenNow, readSchedule, serverNow, syncSchedule, whenScheduleKnown } from "@/lib/serverClock";

const ID = Object.keys(TEACHING_OPENS)[0];
const OPENS = Date.parse(TEACHING_OPENS[ID]);
const DAY = 86_400_000;

describe("reading the server's schedule", () => {
  it("takes the server's time from the reply, halfway through the round trip", () => {
    const s = readSchedule({ now: 10_000, opens: {} }, null, 1_000, 3_000)!;
    expect(s.offset).toBe(8_000);
  });
  it("falls back to the Date header when the reply has no time (an older server)", () => {
    const s = readSchedule(null, "Sat, 05 Dec 2026 12:00:00 GMT", Date.parse("2026-12-05T12:00:00Z"), Date.parse("2026-12-05T12:00:00Z"))!;
    expect(s.offset).toBe(500);
  });
  it("gives up when there's no time at all", () => {
    expect(readSchedule({}, null, 0, 0)).toBeNull();
    expect(readSchedule(null, "not a date", 0, 0)).toBeNull();
  });
  it("the server's opening times win over this build's; junk is ignored", () => {
    const s = readSchedule({ now: 1, opens: { [ID]: "2030-01-01T00:00:00Z", "BAD ID": "2030-01-01T00:00:00Z", other: 12, x: "nope" } }, null, 0, 0)!;
    expect(s.opens[ID]).toBe("2030-01-01T00:00:00Z");
    expect(s.opens["BAD ID"]).toBeUndefined();
    expect(s.opens.other).toBeUndefined();
    expect(s.opens.x).toBeUndefined();
  });
});

describe("locks by the server's clock, not the device's", () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => _resetScheduleForTests());
  afterEach(() => { globalThis.fetch = realFetch; vi.useRealTimers(); });
  const serverAt = (t: number) => { globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ now: t, opens: TEACHING_OPENS }), { headers: { "content-type": "application/json" } })) as typeof fetch; };

  it("device clock 2 days ahead: still locked once the server has answered", async () => {
    vi.useFakeTimers({ now: OPENS + 2 * DAY, toFake: ["Date"] });
    expect(isOpenNow(ID)).toBe(true); // what the device alone would say (the bug)
    serverAt(OPENS - DAY);
    expect(await syncSchedule()).toBe(true);
    expect(isOpenNow(ID)).toBe(false);
    expect(Math.abs(serverNow() - (OPENS - DAY))).toBeLessThan(1000);
  });
  it("device clock 2 days behind: open once the server says so", async () => {
    vi.useFakeTimers({ now: OPENS - 2 * DAY, toFake: ["Date"] });
    expect(isOpenNow(ID)).toBe(false);
    serverAt(OPENS + 60_000);
    await syncSchedule();
    expect(isOpenNow(ID)).toBe(true);
  });
  it("offline: whenScheduleKnown answers false instead of hanging", async () => {
    globalThis.fetch = vi.fn(async () => { throw new TypeError("offline"); }) as typeof fetch;
    expect(await whenScheduleKnown(200)).toBe(false);
  });
  it("teachings without an opening time are always open", () => {
    expect(isOpenNow("not-scheduled-anything", 0)).toBe(true);
  });
});

// a stand-in for the browser's audio element: play() resolves or rejects as told, events are fired by hand
class FakeAudio extends EventTarget {
  static last: FakeAudio;
  static next: "ok" | "fail" | "blocked" = "ok";
  src = ""; preload = ""; currentTime = 0; duration = 0; paused = true;
  constructor() { super(); FakeAudio.last = this; }
  pause() { this.paused = true; }
  play() {
    if (FakeAudio.next === "fail") return Promise.reject(Object.assign(new Error("no source"), { name: "NotSupportedError" }));
    if (FakeAudio.next === "blocked") return Promise.reject(Object.assign(new Error("needs a tap"), { name: "NotAllowedError" }));
    this.paused = false; this.dispatchEvent(new Event("play")); return Promise.resolve();
  }
}

describe("the shared player (Narrate)", () => {
  beforeEach(() => { vi.resetModules(); vi.stubGlobal("Audio", FakeAudio); FakeAudio.next = "ok"; });
  afterEach(() => vi.unstubAllGlobals());
  const load = async () => {
    const m = await import("@/components/Narrate");
    return { m, read: () => m.narrationState() };
  };

  it("counts a view only when the audio really starts", async () => {
    const { m, read } = await load();
    const seen = vi.fn();
    await m.narrateRecording("teaching-a", "/api/teaching/a.mp3", 60, undefined, seen);
    expect(seen).not.toHaveBeenCalled(); // pressed and asked to play, but no sound yet
    FakeAudio.last.dispatchEvent(new Event("playing"));
    FakeAudio.last.dispatchEvent(new Event("playing")); // after a pause and resume
    expect(seen).toHaveBeenCalledTimes(1);
    expect(read().status).toBe("playing");
  });
  it("a recording that won't load fails visibly and counts nothing", async () => {
    const { m, read } = await load();
    const seen = vi.fn();
    FakeAudio.next = "fail";
    await m.narrateRecording("teaching-b", "/api/teaching/b.mp3", 60, undefined, seen);
    expect(read()).toMatchObject({ id: null, status: "idle", failed: "teaching-b" });
    FakeAudio.last.dispatchEvent(new Event("playing"));
    expect(seen).not.toHaveBeenCalled();
  });
  it("an error while loading (a 404 found later) also fails visibly", async () => {
    const { m, read } = await load();
    FakeAudio.next = "ok";
    await m.narrateRecording("teaching-c", "/api/teaching/c.mp3", 60);
    FakeAudio.last.dispatchEvent(new Event("error"));
    expect(read()).toMatchObject({ status: "idle", failed: "teaching-c" });
  });
  it("starting it again clears the failure", async () => {
    const { m, read } = await load();
    FakeAudio.next = "fail";
    await m.narrateRecording("teaching-d", "/x.mp3", 60);
    expect(read().failed).toBe("teaching-d");
    FakeAudio.next = "ok";
    await m.narrateRecording("teaching-d", "/x.mp3", 60);
    expect(read().failed).toBeNull();
  });
  it("a browser that needs a tap leaves it ready to play, not failed", async () => {
    const { m, read } = await load();
    FakeAudio.next = "blocked";
    await m.narrateRecording("teaching-e", "/x.mp3", 60);
    expect(read()).toMatchObject({ id: "teaching-e", status: "paused", failed: null });
  });
});
