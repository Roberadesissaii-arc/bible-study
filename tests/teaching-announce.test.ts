import { beforeEach, describe, expect, it, vi } from "vitest";
import { TEACHINGS } from "@/content/teachings";
import { TEACHING_SCHEDULE } from "@/content/teaching-schedule";

type Result = { devices: number; sent: number; gone: number; failed: number; refused: number };
const sent: { title: string; tag?: string }[] = [];
let reply: () => Promise<Result> = async () => ({ devices: 1, sent: 1, gone: 0, failed: 0, refused: 0 });
vi.mock("../server/push-send", () => ({
  pushMissing: () => [],
  sendToTopic: async (_env: unknown, msg: { title: string; tag?: string }) => { sent.push(msg); return reply(); },
}));
const alerts: { kind: string; fields: Record<string, unknown> }[] = [];
vi.mock("../server/alerts", () => ({ alert: async (kind: string, fields: Record<string, unknown> = {}) => { alerts.push({ kind, fields }); return { delivered: true }; } }));
const { announceOpened, justOpened, retryAfter, WINDOW, _forgetSentForTests } = await import("../server/teaching-announce");
const { setRuntime, localRuntime } = await import("../server/runtime");

const files = new Map<string, string>();
const marker = (id: string) => JSON.parse(files.get(`push/announced/${id}.json`) ?? "null");
const [ID, S] = Object.entries(TEACHING_SCHEDULE)[0];
const OPEN = Date.parse(S.opens);
const MIN = 60_000;
const ok: Result = { devices: 2, sent: 2, gone: 0, failed: 0, refused: 0 };
beforeEach(() => {
  sent.length = 0; alerts.length = 0; files.clear(); _forgetSentForTests();
  reply = async () => ok;
  setRuntime({ ...localRuntime, get: async (p: string) => (files.has(p) ? Buffer.from(files.get(p)!) : null), has: async (p: string) => files.has(p), put: async (p: string, d: Buffer | string) => { files.set(p, String(d)); } });
});
const only = () => sent.filter((m) => m.tag === `teaching-${ID}`);

describe("new-teaching notifications", () => {
  it("use each teaching's own title and subtitle", () => {
    for (const [id, s] of Object.entries(TEACHING_SCHEDULE)) {
      const t = TEACHINGS.find((x) => x.id === id);
      expect(t, id).toBeDefined();
      expect(s.title, id).toBe(t!.title);
      expect(s.line, id).toBe(t!.subtitle ?? t!.blurb);
    }
  });
  it("announce a teaching from its opening time until 3 days later", () => {
    expect(justOpened(OPEN - 1).map(([x]) => x)).not.toContain(ID);
    expect(justOpened(OPEN).map(([x]) => x)).toContain(ID);
    expect(justOpened(OPEN + WINDOW - 1).map(([x]) => x)).toContain(ID);
    expect(justOpened(OPEN + WINDOW).map(([x]) => x)).not.toContain(ID);
  });
  it("send once, even when the server checks again or restarts; the marker says sent only after it was accepted", async () => {
    await announceOpened({}, OPEN + MIN);
    expect(marker(ID)).toMatchObject({ state: "sent", attempts: 1, devices: 2, sent: 2 });
    _forgetSentForTests(); // a restart
    await announceOpened({}, OPEN + 2 * MIN);
    expect(only().map((m) => m.tag)).toEqual([`teaching-${ID}`]);
    expect(only()[0].title).toBe(`New teaching: ${S.title}`);
  });
  it("a failed send is tried again after a pause, and the owner is alerted (audit F04)", async () => {
    reply = async () => { throw new Error("push: couldn't read subscriptions (503)"); };
    await announceOpened({}, OPEN + MIN);
    expect(marker(ID)).toMatchObject({ state: "failed", attempts: 1 });
    expect(alerts).toContainEqual({ kind: "teaching_announce_failed", fields: { id: ID, attempts: 1 } });
    await announceOpened({}, OPEN + MIN + retryAfter(1) - 1); // too soon
    expect(only()).toHaveLength(1);
    reply = async () => ok;
    await announceOpened({}, OPEN + MIN + retryAfter(1));
    expect(only()).toHaveLength(2);
    expect(marker(ID)).toMatchObject({ state: "sent", attempts: 2 });
  });
  it("pauses grow 1, 2, 4 … minutes, at most 30", () => {
    expect([1, 2, 3, 4, 5, 6, 9].map((n) => retryAfter(n) / MIN)).toEqual([1, 2, 4, 8, 16, 30, 30]);
  });
  it("every device refusing counts as a failure; devices simply gone don't", async () => {
    reply = async () => ({ devices: 3, sent: 0, gone: 0, failed: 3, refused: 0 });
    await announceOpened({}, OPEN + MIN);
    expect(marker(ID).state).toBe("failed");
    files.clear(); _forgetSentForTests();
    reply = async () => ({ devices: 2, sent: 0, gone: 2, failed: 0, refused: 0 });
    await announceOpened({}, OPEN + MIN);
    expect(marker(ID).state).toBe("sent");
  });
  it("no devices yet is not a failure", async () => {
    reply = async () => ({ devices: 0, sent: 0, gone: 0, failed: 0, refused: 0 });
    await announceOpened({}, OPEN + MIN);
    expect(marker(ID).state).toBe("sent");
  });
  it("a marker from before states existed counts as sent", async () => {
    files.set(`push/announced/${ID}.json`, JSON.stringify({ id: ID, at: new Date(OPEN).toISOString() }));
    await announceOpened({}, OPEN + MIN);
    expect(only()).toHaveLength(0);
  });
  it("a send that never finished (a crash after 'sending') is tried again after 10 minutes, not before", async () => {
    files.set(`push/announced/${ID}.json`, JSON.stringify({ id: ID, state: "sending", at: new Date(OPEN + MIN).toISOString(), attempts: 1 }));
    await announceOpened({}, OPEN + 5 * MIN);
    expect(only()).toHaveLength(0);
    await announceOpened({}, OPEN + 12 * MIN);
    expect(only()).toHaveLength(1);
    expect(marker(ID)).toMatchObject({ state: "sent", attempts: 2 });
  });
  it("a server down for 2 days still announces when it comes back", async () => {
    await announceOpened({}, OPEN + 2 * 24 * 60 * MIN);
    expect(only()).toHaveLength(1);
  });
  it("never announced within 3 days: marked missed, the owner alerted once, never sent late", async () => {
    await announceOpened({}, OPEN + WINDOW + MIN);
    await announceOpened({}, OPEN + WINDOW + 2 * MIN);
    expect(only()).toHaveLength(0);
    expect(marker(ID).state).toBe("missed");
    expect(alerts.filter((a) => a.kind === "teaching_announce_missed" && a.fields.id === ID)).toHaveLength(1);
  });
  it("storage refusing to write: nothing is sent (it can't record the attempt)", async () => {
    setRuntime({ ...localRuntime, get: async () => null, has: async () => false, put: async () => { throw new Error("storage down"); } });
    await expect(announceOpened({}, OPEN + MIN)).rejects.toThrow(/storage down/);
    expect(sent).toHaveLength(0);
  });
});
