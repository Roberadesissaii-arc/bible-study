// Study Guide AI route, served by Vite (dev and preview) at POST /api/guide.
// One model turn per request via DeepSeek's OpenAI-compatible chat API; the browser runs the tools and sends
// their results back in the next request. The API key stays on the server (read from .env.local, never sent to the page).
// Protections: same-origin only, a per-client rate limit, validated and rebuilt messages, tool allowlist.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import * as STATIC_SPEC from "../src/lib/guide/spec";
import { LIMITS, type WireMessage } from "../src/lib/guide/spec";
/** The tools and system prompt. In dev they are re-read through Vite on every request, so editing spec.ts takes
 *  effect at once (the page and the server never disagree about which tools exist); `vite preview` uses the build's copy. */
type Spec = Pick<typeof STATIC_SPEC, "GUIDE_TOOLS" | "TOOL_NAMES" | "systemPrompt">;
import { mountPlanImages } from "./plan-images";
import { mountVoice } from "./voice";
import { mountPush } from "./push";
import { mountDrama } from "./drama";
import { mountNoteAssist } from "./note-assist";
import { mountCinema } from "./cinema";
import { admit, localRuntime, readText, runtime, setRuntime, today } from "./runtime";
import { supabaseRuntime } from "./supabase-runtime";

const ENDPOINT = "https://api.deepseek.com/chat/completions";
const hits = new Map<string, number[]>();
function rateLimited(who: string): number {
  const now = Date.now(), recent = (hits.get(who) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return Math.ceil((60_000 - (now - recent[0])) / 1000);
  recent.push(now); hits.set(who, recent); return 0;
}

/** Rebuilds the conversation from the request so only well-formed messages reach the model. */
export function checkRequest(raw: string, spec: Spec = STATIC_SPEC): { messages: WireMessage[]; page: string; tools: Set<string> | null } | { error: string } {
  if (raw.length > 400_000) return { error: "too_large" };
  let body: { messages?: unknown; page?: unknown; tools?: unknown };
  try { body = JSON.parse(raw); } catch { return { error: "bad_json" }; }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > LIMITS.messages) return { error: "bad_messages" };
  const cut = (s: unknown) => (typeof s === "string" ? s.slice(0, LIMITS.chars) : "");
  const out: WireMessage[] = [];
  for (const m of body.messages as Record<string, unknown>[]) {
    if (m?.role === "user") out.push({ role: "user", content: cut(m.content) });
    else if (m?.role === "tool" && typeof m.tool_call_id === "string") out.push({ role: "tool", tool_call_id: m.tool_call_id.slice(0, 80), content: cut(m.content) });
    else if (m?.role === "assistant") {
      const calls = Array.isArray(m.tool_calls) ? (m.tool_calls as { id?: unknown; function?: { name?: unknown; arguments?: unknown } }[])
        .filter((c) => typeof c.id === "string" && typeof c.function?.name === "string" && spec.TOOL_NAMES.has(c.function.name as string))
        .slice(0, LIMITS.toolCalls)
        .map((c) => ({ id: (c.id as string).slice(0, 80), type: "function" as const, function: { name: c.function!.name as string, arguments: cut(c.function!.arguments) || "{}" } })) : [];
      out.push({ role: "assistant", content: typeof m.content === "string" ? cut(m.content) : null, ...(calls.length ? { tool_calls: calls } : {}), ...(typeof m.reasoning_content === "string" ? { reasoning_content: cut(m.reasoning_content) } : {}) });
    } else return { error: "bad_role" };
  }
  if (out[0].role !== "user") return { error: "bad_order" };
  // the tools the page says it can run (an older open tab may not have the newest ones)
  const tools = Array.isArray(body.tools) ? new Set((body.tools as unknown[]).filter((t): t is string => typeof t === "string" && spec.TOOL_NAMES.has(t)).slice(0, 80)) : null;
  return { messages: out, page: typeof body.page === "string" ? body.page.slice(0, 200) : "/", tools };
}

const readBody = (req: IncomingMessage) => readText(req, 500_000);
const json = (res: ServerResponse, status: number, o: unknown) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); };

async function handle(req: IncomingMessage, res: ServerResponse, env: Record<string, string>, spec: Spec) {
  const key = env.DEEPSEEK_API_KEY;
  if (!key) return json(res, 503, { error: "not_configured" });
  const wait = rateLimited(req.socket.remoteAddress ?? "local");
  if (wait) return json(res, 429, { error: "rate_limited", retryAfter: wait });
  // who is asking (signed in, when hosted) and whether they have room today; each model turn counts once
  const ok = await admit(req, "guide", 1);
  if ("error" in ok) return json(res, ok.status, { error: ok.error });
  const checked = checkRequest(await readBody(req), spec);
  const { GUIDE_TOOLS, TOOL_NAMES, systemPrompt } = spec;
  if ("error" in checked) return json(res, 400, { error: checked.error });
  // offer only the tools this page can run; a page without the newest tools is told to reload
  const offered = checked.tools ? GUIDE_TOOLS.filter((t) => checked.tools!.has(t.function.name)) : GUIDE_TOOLS;
  const stale = !!checked.tools && offered.length < GUIDE_TOOLS.length;

  let up: Response;
  try {
    up = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: env.DEEPSEEK_MODEL || "deepseek-flash",
        messages: [{ role: "system", content: systemPrompt(checked.page) }, ...checked.messages],
        tools: offered, tool_choice: "auto",
        thinking: { type: "enabled" }, max_tokens: 8000, stream: true,
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch { return json(res, 502, { error: "upstream" }); }
  if (up.status === 401 || up.status === 403) return json(res, 503, { error: "key_rejected" });
  if (up.status === 402 || up.status === 429) return json(res, 429, { error: "busy" });
  if (!up.ok || !up.body) { console.error("[guide] upstream", up.status, (await up.text().catch(() => "")).slice(0, 200)); return json(res, 502, { error: "upstream" }); }

  // Re-stream as JSON lines: {type:"reasoning"|"text", delta} … then {type:"done", message}.
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  const send = (o: unknown) => res.write(JSON.stringify(o) + "\n");
  if (stale) send({ type: "stale" });
  const reader = up.body.getReader(), dec = new TextDecoder();
  let buf = "", content = "", reasoning = "", looping = false;
  const calls: { id: string; name: string; args: string }[] = [];
  // the model sometimes writes a tool call out as text (<point_at text="…"/>) and then repeats it until the token
  // limit; once the reply holds 8 of them, stop reading (the page runs each distinct one once and hides them)
  const textCalls = () => [...content.matchAll(/<([a-z_]+)\b[^<>]*\/?>/g)].filter((m) => TOOL_NAMES.has(m[1])).length;
  try {
    for (;;) {
      if (looping) { await reader.cancel().catch(() => {}); break; }
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        let chunk: { choices?: { delta?: { content?: unknown; reasoning_content?: unknown; tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[] };
        try { chunk = JSON.parse(data); } catch { continue; }
        const d = chunk.choices?.[0]?.delta ?? {};
        if (typeof d.content === "string" && d.content) { content += d.content; send({ type: "text", delta: d.content }); if (d.content.includes(">") && textCalls() >= 8) { looping = true; break; } }
        if (typeof d.reasoning_content === "string" && d.reasoning_content) { reasoning += d.reasoning_content; send({ type: "reasoning", delta: d.reasoning_content }); }
        for (const tc of d.tool_calls ?? []) {
          const k = tc.index ?? 0;
          calls[k] ??= { id: "", name: "", args: "" };
          if (tc.id) calls[k].id = tc.id;
          if (tc.function?.name) calls[k].name += tc.function.name;
          if (tc.function?.arguments) calls[k].args += tc.function.arguments;
        }
      }
    }
    const kept = calls.filter((c) => c && TOOL_NAMES.has(c.name)).slice(0, LIMITS.toolCalls);
    const tool_calls = kept.map((c, i) => ({ id: c.id || `call_${i}`, type: "function", function: { name: c.name, arguments: c.args || "{}" } }));
    send({ type: "done", message: { role: "assistant", content: content || null, ...(tool_calls.length ? { tool_calls } : {}), ...(reasoning ? { reasoning_content: reasoning } : {}) } });
  } catch { send({ type: "error" }); }
  res.end();
}

/** GET /api/usage-local: today's use as this computer counts it, only where nobody signs in to the server (the dev
 *  server, where everyone is "owner" and use goes to .data/records instead of the database). The hosted server
 *  answers 404, because there the account menu's numbers come from the database. */
function mountUsageLocal(mount: (path: string, fn: Mw) => void) {
  mount("/api/usage-local", (req, res, next) => {
    if (req.method !== "GET") return next();
    const rt = runtime();
    if (rt.requireUser) return json(res, 404, { error: "not_here" });
    void rt.usage("owner", today()).then((u) => json(res, 200, { guide: u.guide ?? 0, voice_chars: u.voiceChars ?? 0, pictures: u.pictures ?? 0 }));
  });
}

/** GET /api/health: which services this server has keys for (true/false only, never a value), to diagnose setup. */
function mountHealth(mount: (path: string, fn: Mw) => void, env: Record<string, string>) {
  mount("/api/health", (req, res, next) => {
    if (req.method !== "GET") return next();
    const has = (k: string) => !!(env[k] ?? "").trim();
    json(res, 200, {
      studyGuideAI: has("DEEPSEEK_API_KEY"),
      voices: has("ELEVENLABS_API_KEY") || (has("FISH_API_KEY") && has("FISH_VOICE_ID")),
      pictures: has("XAI_API_KEY"),
      storage: has("SUPABASE_URL") && (has("SUPABASE_SECRET_KEY") || has("SUPABASE_SERVICE_ROLE_KEY")),
      sharedLimits: has("UPSTASH_REDIS_REST_URL") && has("UPSTASH_REDIS_REST_TOKEN"),
      notifications: has("VITE_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY"),
    });
  });
}

/** Vite plugin: mounts the route on the dev server and on `vite preview`. */
type Mw = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
export function guideApi(env: Record<string, string>): Plugin {
  // On this computer there are no accounts (the owner's limits), but made voices, pictures and the daily counters are
  // saved to Supabase when it is set up, so what is made here is what the live site plays (and is made only once).
  const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (env.SUPABASE_URL && secret && env.VITE_CLOUD !== "off") {
    const cloud = supabaseRuntime(env.SUPABASE_URL, secret);
    setRuntime({ ...localRuntime, get: cloud.get, put: cloud.put, has: cloud.has, list: cloud.list, record: cloud.record, saveRecord: cloud.saveRecord });
  }
  const mount = (server: { middlewares: { use: (path: string, fn: Mw) => void }; ssrLoadModule?: (url: string) => Promise<Record<string, unknown>> }) => {
    // dev: always the current spec.ts; preview: the copy bundled with the config
    const spec = async (): Promise<Spec> => (server.ssrLoadModule ? ((await server.ssrLoadModule("/src/lib/guide/spec.ts")) as unknown as Spec) : STATIC_SPEC);
    server.middlewares.use("/api/guide", (req, res, next) => {
      if (req.method !== "POST") return next();
      spec().then((sp) => handle(req, res, env, sp)).catch(() => json(res, 500, { error: "server" }));
    });
    mountPlanImages((p, fn) => server.middlewares.use(p, fn), env);
    mountVoice((p, fn) => server.middlewares.use(p, fn), env);
    mountDrama((p, fn) => server.middlewares.use(p, fn));
    mountNoteAssist((p, fn) => server.middlewares.use(p, fn), env);
    mountHealth((p, fn) => server.middlewares.use(p, fn), env);
    mountPush((p, fn) => server.middlewares.use(p, fn), env);
    mountUsageLocal((p, fn) => server.middlewares.use(p, fn));
    // local renders can be previewed only on this computer's dev server, never on the hosted site
    mountCinema((p, fn) => server.middlewares.use(p, fn), { preview: !!server.ssrLoadModule });
  };
  return { name: "guide-api", configureServer: mount, configurePreviewServer: mount };
}

/** All the /api routes as one request handler, for the hosted server (server/prod.ts).
 *  Mount paths are stripped from req.url the way Vite's connect server does, so the routes behave the same. */
export function apiHandler(env: Record<string, string>): (req: IncomingMessage, res: ServerResponse) => void {
  const routes: [string, Mw][] = [];
  const add = (path: string, fn: Mw) => routes.push([path, fn]);
  add("/api/guide", (req, res, next) => { if (req.method !== "POST") return next(); handle(req, res, env, STATIC_SPEC).catch(() => json(res, 500, { error: "server" })); });
  mountPlanImages(add, env);
  mountVoice(add, env);
  mountDrama(add);
  mountNoteAssist(add, env);
  mountHealth(add, env);
  mountPush(add, env);
  mountCinema(add, { preview: false });
  return (req, res) => {
    const url = req.url ?? "/";
    const run = (i: number) => {
      const r = routes.slice(i).findIndex(([p]) => url === p || url.startsWith(p + "/") || url.startsWith(p + "?"));
      if (r < 0) { res.statusCode = 404; res.setHeader("Content-Type", "application/json"); res.end('{"error":"not_found"}'); return; }
      const [path, fn] = routes[i + r];
      req.url = url.slice(path.length) || "/";
      fn(req, res, () => { req.url = url; run(i + r + 1); });
    };
    run(0);
  };
}
