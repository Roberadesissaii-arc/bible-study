import { beforeEach, describe, expect, it, vi } from "vitest";
import { TEACHINGS } from "@/content/teachings";
import { TEACHING_SCHEDULE } from "@/content/teaching-schedule";

const sent: { title: string; tag?: string }[] = [];
vi.mock("../server/push-send", () => ({
  pushMissing: () => [],
  sendToTopic: async (_env: unknown, msg: { title: string; tag?: string }) => { sent.push(msg); return { devices: 1, sent: 1, gone: 0, failed: 0, refused: 0 }; },
}));
const { announceOpened, justOpened } = await import("../server/teaching-announce");
const { setRuntime, localRuntime } = await import("../server/runtime");

const files = new Map<string, string>();
beforeEach(() => {
  sent.length = 0; files.clear();
  setRuntime({ ...localRuntime, has: async (p: string) => files.has(p), put: async (p: string, d: Buffer | string) => { files.set(p, String(d)); } });
});

describe("new-teaching notifications", () => {
  it("use each teaching's own title and subtitle", () => {
    for (const [id, s] of Object.entries(TEACHING_SCHEDULE)) {
      const t = TEACHINGS.find((x) => x.id === id);
      expect(t, id).toBeDefined();
      expect(s.title, id).toBe(t!.title);
      expect(s.line, id).toBe(t!.subtitle ?? t!.blurb);
    }
  });
  it("announce a teaching only from its opening time until 24 hours later", () => {
    const [id, s] = Object.entries(TEACHING_SCHEDULE)[0];
    const at = Date.parse(s.opens);
    expect(justOpened(at - 1).map(([x]) => x)).not.toContain(id);
    expect(justOpened(at).map(([x]) => x)).toContain(id);
    expect(justOpened(at + 23 * 3600_000).map(([x]) => x)).toContain(id);
    expect(justOpened(at + 24 * 3600_000).map(([x]) => x)).not.toContain(id);
  });
  it("send once, even when the server checks again or restarts", async () => {
    const [id, s] = Object.entries(TEACHING_SCHEDULE)[0];
    const at = Date.parse(s.opens) + 60_000;
    await announceOpened({}, at);
    await announceOpened({}, at + 60_000);
    expect(sent.map((m) => m.tag)).toEqual([`teaching-${id}`]);
    expect(sent[0].title).toBe(`New teaching: ${s.title}`);
    expect(files.has(`push/announced/${id}.json`)).toBe(true);
  });
});
