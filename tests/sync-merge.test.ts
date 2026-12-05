// How two copies of reading history, plan progress and practice are combined (post-launch audit F08, F09).
import { describe, expect, it } from "vitest";
import { mergePlans, mergePractice, mergeReading } from "@/lib/syncMerge";
import type { PlansState, PracticeState, Reading } from "@/lib/store";
import { key } from "@/lib/sync";

const plans = (p: PlansState) => p;
const guest = plans({ progress: { ruth: { startedAt: 100, completed: { s1: 110, s2: 120 }, reflections: { s1: "guest note" }, reflectedAt: { s1: 111 } } } });
const account = plans({ progress: {
  ruth: { startedAt: 50, completed: { s3: 60 }, reflections: { s3: "account note" }, reflectedAt: { s3: 61 } },
  jonah: { startedAt: 70, completed: { s1: 80 }, reflections: {} },
} });

describe("plan progress (F08, F09)", () => {
  it("a guest's progress and the account's are both kept when the guest signs in", () => {
    const m = mergePlans(guest, account);
    expect(Object.keys(m.progress.ruth.completed).sort()).toEqual(["s1", "s2", "s3"]);
    expect(m.progress.ruth.reflections).toEqual({ s1: "guest note", s3: "account note" });
    expect(m.progress.ruth.startedAt).toBe(50);
    expect(m.progress.jonah.completed).toEqual({ s1: 80 });
  });
  it("the order of the two copies doesn't matter, and merging again changes nothing (devices settle)", () => {
    const ab = mergePlans(guest, account), ba = mergePlans(account, guest);
    expect(key(ab)).toBe(key(ba));
    expect(key(mergePlans(ab, account))).toBe(key(ab));
    expect(key(mergePlans(ab, ab))).toBe(key(ab));
  });
  it("marking a session not done wins over an older 'done' from another device, and a later 'done' wins over it", () => {
    const phone = plans({ progress: { ruth: { startedAt: 1, completed: {}, reflections: {}, undone: { s1: 200 } } } });
    const laptop = plans({ progress: { ruth: { startedAt: 1, completed: { s1: 150 }, reflections: {} } } });
    expect(mergePlans(phone, laptop).progress.ruth.completed).toEqual({});
    const later = plans({ progress: { ruth: { startedAt: 1, completed: { s1: 250 }, reflections: {} } } });
    expect(mergePlans(phone, later).progress.ruth.completed).toEqual({ s1: 250 });
  });
  it("the later reflection wins; with no times, the longer one (never an empty merge)", () => {
    const a = plans({ progress: { p: { startedAt: 1, completed: {}, reflections: { s: "first draft" }, reflectedAt: { s: 10 } } } });
    const b = plans({ progress: { p: { startedAt: 1, completed: {}, reflections: { s: "edited" }, reflectedAt: { s: 20 } } } });
    expect(mergePlans(a, b).progress.p.reflections.s).toBe("edited");
    const old1 = plans({ progress: { p: { startedAt: 1, completed: {}, reflections: { s: "short" } } } });
    const old2 = plans({ progress: { p: { startedAt: 1, completed: {}, reflections: { s: "a longer thought" } } } });
    expect(mergePlans(old1, old2).progress.p.reflections.s).toBe("a longer thought");
    expect(mergePlans(old2, old1).progress.p.reflections.s).toBe("a longer thought");
  });
  it("restarting a plan isn't undone by an older copy, but work after the restart is kept", () => {
    const restarted = plans({ progress: {}, resets: { ruth: 300 } });
    const stale = plans({ progress: { ruth: { startedAt: 100, completed: { s1: 110, s2: 320 }, reflections: { s1: "old" }, reflectedAt: { s1: 111 } } } });
    const m = mergePlans(restarted, stale);
    expect(m.progress.ruth.completed).toEqual({ s2: 320 });
    expect(m.progress.ruth.reflections).toEqual({});
    expect(m.progress.ruth.startedAt).toBe(320);
    const onlyOld = plans({ progress: { ruth: { startedAt: 100, completed: { s1: 110 }, reflections: {} } } });
    expect(mergePlans(restarted, onlyOld).progress.ruth).toBeUndefined();
    expect(mergePlans(restarted, onlyOld).resets).toEqual({ ruth: 300 });
  });
  it("copies from before this change (no undone, reflectedAt or resets) still merge", () => {
    expect(mergePlans({ progress: {} }, null).progress).toEqual({});
    expect(mergePlans(undefined, account).progress.jonah.completed).toEqual({ s1: 80 });
  });
});

describe("practice (F08, F09)", () => {
  const a: PracticeState = { attempts: { q1: { correct: true, at: 10, tries: 1, reflection: "why" }, q2: { correct: false, at: 30, tries: 3 } }, reviewed: { b1: { at: 5, count: 1 } } };
  const b: PracticeState = { attempts: { q2: { correct: true, at: 40, tries: 2 }, q3: { correct: null, at: 50, tries: 1 } }, reviewed: { b1: { at: 9, count: 3 }, b2: { at: 1, count: 1 } } };
  it("keeps every question answered on either side, the latest answer and the most tries", () => {
    const m = mergePractice(a, b);
    expect(Object.keys(m.attempts).sort()).toEqual(["q1", "q2", "q3"]);
    expect(m.attempts.q2).toEqual({ correct: true, at: 40, tries: 3 });
    expect(m.attempts.q1.reflection).toBe("why");
    expect(m.reviewed).toEqual({ b1: { at: 9, count: 3 }, b2: { at: 1, count: 1 } });
  });
  it("is order-independent and settles", () => {
    expect(key(mergePractice(a, b))).toBe(key(mergePractice(b, a)));
    expect(key(mergePractice(mergePractice(a, b), b))).toBe(key(mergePractice(a, b)));
  });
});

describe("reading history (F08, F09)", () => {
  const ref = (book: string, ch: number) => ({ book, ch, ed: "web" });
  const phone: Reading = { last: ref("RUT", 2), recents: [{ ref: ref("RUT", 2), at: 300 }, { ref: ref("GEN", 1), at: 100 }] };
  const laptop: Reading = { last: ref("JHN", 3), recents: [{ ref: ref("JHN", 3), at: 200 }, { ref: ref("GEN", 1), at: 150 }] };
  it("unions the chapters, newest first, and 'last' is the most recent place", () => {
    const m = mergeReading(phone, laptop);
    expect(m.recents.map((r) => `${r.ref.book}.${r.ref.ch}@${r.at}`)).toEqual(["RUT.2@300", "JHN.3@200", "GEN.1@150"]);
    expect(m.last).toEqual(ref("RUT", 2));
    expect(key(mergeReading(laptop, phone))).toBe(key(m));
  });
  it("keeps at most 12 chapters", () => {
    const many: Reading = { last: null, recents: Array.from({ length: 10 }, (_, i) => ({ ref: ref("PSA", i + 1), at: i })) };
    const more: Reading = { last: null, recents: Array.from({ length: 10 }, (_, i) => ({ ref: ref("PRO", i + 1), at: 100 + i })) };
    expect(mergeReading(many, more).recents).toHaveLength(12);
  });
});

describe("canonical key", () => {
  it("is the same whatever the key order (the database's jsonb reorders keys)", () => {
    expect(key({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: null } })).toBe(key({ a: { c: null, d: [1, { x: 1, y: 2 }] }, b: 1 }));
    expect(key([2, 1])).not.toBe(key([1, 2]));
  });
});
