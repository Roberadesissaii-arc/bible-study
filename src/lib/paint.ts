// Paints a picture on the server with xAI's image model (see server/plan-images.ts), in the app's illustration style.
// One request per picture at a time: a second call for the same id while the first runs waits for it.
const inflight = new Map<string, Promise<string | null>>();
export const pictureId = (label: string) => `my-${label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "picture"}-${Date.now().toString(36)}`;

export function paintPicture(id: string, scene: string): Promise<string | null> {
  const running = inflight.get(id);
  if (running) return running;
  const job = (async () => {
    try {
      const r = await fetch("/api/plan-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, scene }) });
      const j = (await r.json().catch(() => ({}))) as { url?: string };
      return r.ok && j.url ? j.url : null;
    } catch { return null; }
  })().finally(() => inflight.delete(id));
  inflight.set(id, job);
  return job;
}
