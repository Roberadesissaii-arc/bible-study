// Addresses that come from shared data (another member's study card) are checked where they are used (audit F14):
// only the app's own paths and https pictures are opened or shown; javascript:, data:, blob: and other schemes never are.

/** a picture address safe to open in a new tab or show: same-site path ("/…", not "//…") or https */
export function safeImageUrl(src: unknown): string | null {
  if (typeof src !== "string") return null;
  const s = src.trim();
  if (!s || s.length > 2048 || [...s].some((ch) => ch.charCodeAt(0) < 32 || /\s/.test(ch))) return null;
  if (s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\")) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.href : null;
  } catch { return null; }
}

/** open a picture in a new tab only when its address is safe */
export function openImage(src: unknown, open: (url: string) => void = (url) => { window.open(url, "_blank", "noopener,noreferrer"); }): boolean {
  const url = safeImageUrl(src);
  if (url) open(url);
  return !!url;
}
