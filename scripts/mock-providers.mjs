// Stand-ins for the paid providers, for browser tests: nothing here ever reaches DeepSeek or xAI.
//   node scripts/mock-providers.mjs [port=4399]
//   POST /chat/completions   streams the next scripted DeepSeek reply (OpenAI-style SSE), or a short text answer
//   POST /images             an xAI-style picture (a tiny JPEG), counted
//   POST /__queue            body: an array of replies [{ content?, tool_calls?: [{ name, arguments }] }] to send next
//   GET  /__stats            { chat, images, lastUser, toolResults } — calls, the last user message, the tool results sent back
//   POST /__reset            clears the queue and the counts
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 4399);
let queue = [], chat = 0, images = 0, lastUser = "", toolResults = [];
const byCall = new Map();
const JPEG = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==", "base64");
const read = (req) => new Promise((ok) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => ok(Buffer.concat(c).toString("utf8"))); });

createServer(async (req, res) => {
  const body = await read(req);
  const json = (s, o) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/__queue" && req.method === "POST") { queue.push(...JSON.parse(body)); return json(200, { queued: queue.length }); }
  if (req.url === "/__reset") { queue = []; chat = 0; images = 0; lastUser = ""; toolResults = []; byCall.clear(); return json(200, { ok: true }); }
  if (req.url === "/__stats") return json(200, { chat, images, lastUser, queued: queue.length, toolResults });
  if (req.url === "/images") { images++; return json(200, { data: [{ b64_json: JPEG.toString("base64") }] }); }
  if (req.url === "/chat/completions") {
    chat++;
    try { const msgs = JSON.parse(body).messages ?? []; lastUser = [...msgs].reverse().find((m) => m.role === "user")?.content?.split("\n\n<page>")[0] ?? ""; for (const m of msgs) if (m.role === "tool" && !byCall.has(m.tool_call_id)) { byCall.set(m.tool_call_id, 1); toolResults.push(String(m.content).slice(0, 300)); } } catch { /* ignore */ }
    const next = queue.shift() ?? { content: "Here is what I found." };
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const send = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
    if (next.content) send({ choices: [{ delta: { content: next.content } }] });
    (next.tool_calls ?? []).forEach((c, i) => send({ choices: [{ delta: { tool_calls: [{ index: i, id: `call_${chat}_${i}`, function: { name: c.name, arguments: JSON.stringify(c.arguments ?? {}) } }] } }] }));
    send({ choices: [{ delta: {} }], usage: { prompt_tokens: 50, completion_tokens: 10, total_tokens: 60 } });
    return res.end("data: [DONE]\n\n");
  }
  json(404, { error: "not_found" });
}).listen(port, "127.0.0.1", () => console.log(`mock providers on http://127.0.0.1:${port}`));
