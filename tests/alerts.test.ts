import { afterEach, describe, expect, it, vi } from "vitest";
import { alert, alertText, enableAlerts, resetAlerts, type AlertDeps } from "../server/alerts";
import { localRuntime, setRuntime } from "../server/runtime";
import { reserve } from "../server/budget";

const PUSH = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SECRET_KEY: "s", VITE_VAPID_PUBLIC_KEY: "p", VAPID_PRIVATE_KEY: "k", VAPID_SUBJECT: "mailto:x@example.org" };
const deps = () => {
  const d = { fetch: vi.fn(async () => new Response("ok")), pushAdmins: vi.fn(async () => ({ sent: 2 })) };
  return d as unknown as AlertDeps & typeof d;
};
afterEach(() => { resetAlerts(); setRuntime(localRuntime); vi.restoreAllMocks(); });

describe("F23 operations alerts", () => {
  it("only logs, and delivers nothing, until the production server turns delivery on", async () => {
    const d = deps(); const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await alert("fatal", { source: "uncaught_exception" }, d)).toEqual({ delivered: false });
    expect(d.pushAdmins).not.toHaveBeenCalled(); expect(d.fetch).not.toHaveBeenCalled();
    expect(JSON.parse(err.mock.calls[0][0] as string)).toMatchObject({ level: "error", event: "alert", kind: "fatal", source: "uncaught_exception" });
  });
  it("pushes to the admins' devices and posts to the webhook once delivery is on", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    enableAlerts({ ...PUSH, ALERT_WEBHOOK_URL: "https://hooks.example.org/abc" });
    const d = deps();
    const r = await alert("budget_exhausted", { provider: "deepseek", span: "day", limit: 100 }, d, 1_000_000);
    expect(r).toEqual({ delivered: true, pushed: 2, webhook: true });
    expect(d.pushAdmins).toHaveBeenCalledWith(expect.anything(), "Bible Ever: budget exhausted", "Bible Ever alert: budget_exhausted (provider=deepseek, span=day, limit=100)");
    const [url, init] = d.fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://hooks.example.org/abc");
    expect(JSON.parse(init.body as string)).toEqual({ text: expect.stringContaining("budget_exhausted"), content: expect.stringContaining("budget_exhausted") });
  });
  it("sends the same kind at most once every 30 minutes, other kinds still go out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    enableAlerts(PUSH); const d = deps();
    expect((await alert("fatal", {}, d, 0)).delivered).toBe(true);
    expect((await alert("fatal", {}, d, 29 * 60_000)).delivered).toBe(false);
    expect((await alert("teaching_announce_failed", { id: "x" }, d, 29 * 60_000)).delivered).toBe(true);
    expect((await alert("fatal", {}, d, 31 * 60_000)).delivered).toBe(true);
    expect(d.pushAdmins).toHaveBeenCalledTimes(3);
  });
  it("ignores a webhook that is not https, and survives a delivery failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    enableAlerts({ ...PUSH, ALERT_WEBHOOK_URL: "http://169.254.169.254/x" });
    const d = deps(); d.pushAdmins.mockRejectedValueOnce(new Error("push down"));
    const r = await alert("fatal", {}, d, 5);
    expect(d.fetch).not.toHaveBeenCalled();
    expect(r.pushed).toBeUndefined();
    expect(warn.mock.calls.some(([l]) => String(l).includes("alert_delivery_failed"))).toBe(true);
  });
  it("gives up on a hanging delivery within about 2.5 seconds", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(console, "warn").mockImplementation(() => {});
    enableAlerts(PUSH); const d = deps(); d.pushAdmins.mockImplementationOnce(() => new Promise(() => {}));
    const t0 = Date.now(); await alert("fatal", {}, d, 7);
    expect(Date.now() - t0).toBeLessThan(4000);
  });
  it("alert text holds only short plain fields", () => {
    expect(alertText("fatal", { event: "x\ny", long: "a".repeat(200), empty: "" })).toBe(`Bible Ever alert: fatal (event=x y, long=${"a".repeat(80)})`);
  });
  it("a spent budget raises budget_exhausted", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {}); const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const env = { DEEPSEEK_DAILY_TOKENS: "10" };
    expect(await reserve(env, "deepseek", 11)).toBeNull();
    expect(err.mock.calls.map(([l]) => JSON.parse(String(l))).some((l) => l.event === "alert" && l.kind === "budget_exhausted" && l.provider === "deepseek")).toBe(true);
  });
});
