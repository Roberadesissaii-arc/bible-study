// Paints a picture on the server with xAI's image model (see server/plan-images.ts), in the app's illustration style.
import { track } from "./usage";
import { apiFetch, canUsePaid, needAccount } from "./account";
// One request per picture at a time: a second call for the same id while the first runs waits for it.
const inflight = new Map<string, Promise<string | null>>();
export const pictureId = (label: string) => `my-${label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "picture"}-${Date.now().toString(36)}`;

export function paintPicture(id: string, scene: string): Promise<string | null> {
  const running = inflight.get(id);
  if (running) return running;
  // pictures need an account (so usage can be tracked); guests are asked to create a free one
  if (!canUsePaid()) { needAccount("pictures"); return Promise.resolve(null); }
  void track("picture_painted", { kind: id.startsWith("my-pic-") ? "canvas" : "plan_cover" });
  const job = (async () => {
    try {
      const r = await apiFetch("/api/plan-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, scene }) });
      const j = (await r.json().catch(() => ({}))) as { url?: string };
      return r.ok && j.url ? j.url : null;
    } catch { return null; }
  })().finally(() => inflight.delete(id));
  inflight.set(id, job);
  return job;
}
