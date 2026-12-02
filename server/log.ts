// Structured logs: one JSON object per line on stdout/stderr, so Render's log search and alerts can filter by
// `event` and `level`. Never pass secrets, tokens, request bodies or user content here.
export type Level = "info" | "warn" | "error";
export function log(level: Level, event: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(line); else if (level === "warn") console.warn(line); else console.log(line);
}
