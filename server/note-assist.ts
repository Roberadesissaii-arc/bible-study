// AI help for writing a study note (the Add note dialog's sparkle buttons).
//   POST /api/note-assist  { ref, passage, title?, body?, tags?, field: "title" | "body" | "tags" | "all" }
//   → { title?, body?, tags? }
// It reads the passage itself and whatever the person has already written, and fills only what was asked for.
// Counts as one Study Guide message (accounts and daily limits as for the guide). Server-side: the key stays here.
import type { IncomingMessage, ServerResponse } from "node:http";
import { admit } from "./runtime";
import { bodyError, readBody } from "./http";
import { release, reserve, settle, tokensOf } from "./budget";

type Field = "title" | "body" | "tags" | "all";
const json = (res: ServerResponse, status: number, o: unknown) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); };
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");

async function assist(req: IncomingMessage, res: ServerResponse, env: Record<string, string>) {
  if (!env.DEEPSEEK_API_KEY) return json(res, 503, { error: "not_configured" });
  let input: Record<string, unknown>;
  let raw: string;
  try { raw = await readBody(req, 20_000); } catch (e) { return bodyError(res, e); }
  try { input = JSON.parse(raw); } catch { return json(res, 400, { error: "bad_json" }); }
  if (!input || typeof input !== "object") return json(res, 400, { error: "bad_request" });
  const field = (["title", "body", "tags", "all"] as const).find((f) => f === input.field) as Field | undefined;
  const ref = clip(input.ref, 80), passage = clip(input.passage, 6000);
  if (!field || !ref || !passage) return json(res, 400, { error: "bad_request" });
  const ok = await admit(req, "guide", 1, env);
  if ("error" in ok) return json(res, ok.status, { error: ok.error, limit: ok.limit });

  const have = { title: clip(input.title, 120), body: clip(input.body, 3000), tags: clip(input.tags, 200) };
  const want = field === "all" ? ["title", "body", "tags"] : [field];
  const system = [
    "You help someone write a personal Bible study note on a passage (World English Bible).",
    "Write in plain, warm English, as the person's own study note — observations and a question or application, not a sermon. Stay faithful to what the passage says; do not invent facts.",
    "title: 2 to 6 words. body: 2 to 4 short sentences (at most 70 words) — what the passage says, one thing to notice, and one question or application. tags: 2 to 4 lowercase single words or short names (people, places, themes).",
    "If the person has already written something, build on it and keep their meaning; when writing only the title or tags, base them on their note as well as the passage.",
    `Return ONLY JSON with exactly these keys: ${want.map((k) => `"${k}"`).join(", ")}. tags is an array of strings.`,
  ].join("\n");
  const user = `Passage: ${ref}\n${passage}\n\nAlready written —\nTitle: ${have.title || "(empty)"}\nNote: ${have.body || "(empty)"}\nTags: ${have.tags || "(empty)"}\n\nWrite: ${want.join(", ")}`;
  // site-wide token budget (F05): reserve the worst case, settle with the reported usage
  const budget = await reserve(env, "deepseek", tokensOf(system.length + user.length) + 500);
  if (!budget) return json(res, 503, { error: "budget" });
  let used: number | null = null;
  try {
    const r = await fetch(env.DEEPSEEK_ENDPOINT || "https://api.deepseek.com/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({ model: env.DEEPSEEK_MODEL || "deepseek-flash", messages: [{ role: "system", content: system }, { role: "user", content: user }], response_format: { type: "json_object" }, thinking: { type: "disabled" }, temperature: 0.5, max_tokens: 500, stream: false }),
      signal: AbortSignal.timeout(45_000),
    });
    const j = (await r.json().catch(() => null)) as { usage?: { total_tokens?: number }; choices?: { message?: { content?: string } }[] } | null;
    used = r.ok ? Number(j?.usage?.total_tokens) || null : 0;
    const out = JSON.parse(j?.choices?.[0]?.message?.content ?? "{}") as { title?: unknown; body?: unknown; tags?: unknown };
    const result: { title?: string; body?: string; tags?: string[] } = {};
    if (want.includes("title")) result.title = clip(out.title, 80);
    if (want.includes("body")) result.body = typeof out.body === "string" ? out.body.trim().slice(0, 1200) : "";
    if (want.includes("tags")) result.tags = (Array.isArray(out.tags) ? out.tags : String(out.tags ?? "").split(",")).map((t) => clip(t, 30).toLowerCase()).filter(Boolean).slice(0, 5);
    if (!result.title && !result.body && !result.tags?.length) return json(res, 502, { error: "empty" });
    return json(res, 200, result);
  } catch { return json(res, 502, { error: "failed" }); }
  finally { if (used === 0) await release(budget); else if (used !== null) await settle(budget, used); }
}

type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function mountNoteAssist(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/note-assist", (req, res, next) => {
    if (req.method !== "POST") return next();
    assist(req, res, env).catch(() => json(res, 500, { error: "server" }));
  });
}
