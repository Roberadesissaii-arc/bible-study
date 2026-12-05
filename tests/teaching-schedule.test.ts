import { describe, expect, it } from "vitest";
import { TEACHINGS } from "@/content/teachings";
import { TEACHING_OPENS, isTeachingOpen } from "@/content/teaching-schedule";

describe("scheduled teachings", () => {
  it("name released teachings, each opening at its own valid time", () => {
    const ids = new Set(TEACHINGS.map((t) => t.id));
    const times = Object.entries(TEACHING_OPENS).map(([id, at]) => { expect(ids.has(id), id).toBe(true); return Date.parse(at); });
    for (const t of times) expect(Number.isFinite(t)).toBe(true);
    expect(new Set(times).size).toBe(times.length);
  });
  it("use the opening time as the publish time, so the New badge moves to a teaching when it opens", () => {
    for (const t of TEACHINGS) if (TEACHING_OPENS[t.id]) expect(t.published, t.id).toBe(TEACHING_OPENS[t.id]);
  });
  it("open exactly at their time", () => {
    const [id, at] = Object.entries(TEACHING_OPENS)[0];
    expect(isTeachingOpen(id, Date.parse(at) - 1)).toBe(false);
    expect(isTeachingOpen(id, Date.parse(at))).toBe(true);
    expect(isTeachingOpen("not-scheduled", 0)).toBe(true);
  });
});
