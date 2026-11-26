// Writes a short title and a one-line summary for every chapter of the Bible (src/data/chapter-titles.json), for the
// chapter card in the Bible Reader. Each book is sent to the AI with every chapter's own opening, middle and closing
// verses, so the titles are grounded in the text. Safe to run again: books already done are kept.
//   npx tsx --tsconfig tsconfig.app.json scripts/chapter-titles.ts [BOOK…]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import books from "../src/data/books.json";

type Titles = Record<string, [string, string][]>; // book → per chapter [title, summary]
const OUT = "src/data/chapter-titles.json";
const env: Record<string, string> = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(line); if (m) env[m[1]] = m[2].trim(); }
const done: Titles = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const only = process.argv.slice(2);

type Chapter = { n: number; blocks: { k: string; s?: { v: number; t: string }[] }[] };
const text = (c: Chapter) => c.blocks.flatMap((b) => b.s ?? []).map((s) => s.t.replace(/⟦\d+⟧/g, "")).join(" ").replace(/\s+/g, " ");
const glimpse = (t: string) => t.length <= 700 ? t : `${t.slice(0, 320)} … ${t.slice(Math.floor(t.length / 2) - 120, Math.floor(t.length / 2) + 120)} … ${t.slice(-160)}`;

async function ask(book: { id: string; name: string }, chapters: Chapter[]): Promise<[string, string][]> {
  const list = chapters.map((c) => `Chapter ${c.n}: ${glimpse(text(c))}`).join("\n\n");
  const system = [
    "You title the chapters of the Bible for a Bible-reading app, from the World English Bible text given.",
    "For EACH chapter return a title and a summary, faithful to that chapter's own content.",
    "Title: 2 to 5 words, title-like and evocative but accurate (e.g. \"The Fiery Furnace\", \"Creation\", \"The Lord Is My Shepherd\", \"The Woman at the Well\"). No chapter numbers. Use well-known names for famous passages.",
    "Summary: one sentence, at most 22 words, plain and factual, naming the main people and events. No interpretation or doctrine.",
    `Return ONLY JSON: {"chapters":[{"n":1,"title":"…","summary":"…"},…]} with exactly ${chapters.length} entries in order.`,
  ].join("\n");
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({ model: env.DEEPSEEK_MODEL || "deepseek-flash", messages: [{ role: "system", content: system }, { role: "user", content: `Book: ${book.name}\n\n${list}` }], response_format: { type: "json_object" }, thinking: { type: "disabled" }, temperature: 0.3, max_tokens: 8000, stream: false }),
      signal: AbortSignal.timeout(180_000),
    }).catch(() => null);
    const j = r?.ok ? (await r.json()) as { choices: { message: { content: string } }[] } : null;
    try {
      const out = (JSON.parse(j!.choices[0].message.content) as { chapters: { n: number; title: string; summary: string }[] }).chapters;
      if (out.length === chapters.length && out.every((c, i) => c.n === chapters[i].n && c.title?.trim() && c.summary?.trim())) return out.map((c) => [c.title.trim(), c.summary.trim()]);
    } catch { /* retry */ }
  }
  throw new Error(`No usable titles for ${book.name}`);
}

const todo = (books as { id: string; name: string; chapters: number }[]).filter((b) => (only.length ? only.includes(b.id) : !done[b.id]));
let next = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  while (next < todo.length) {
    const b = todo[next++];
    const data = JSON.parse(readFileSync(`public/data/web/${b.id}.json`, "utf8")) as { chapters: Chapter[] };
    const out: [string, string][] = [];
    try {
      for (let i = 0; i < data.chapters.length; i += 25) {
        const part = data.chapters.slice(i, i + 25);
        // long books in parts; a part that fails is tried again in smaller pieces
        try { out.push(...await ask(b, part)); }
        catch { for (let k = 0; k < part.length; k += 6) out.push(...await ask(b, part.slice(k, k + 6))); }
      }
    } catch (e) { console.log(`  ✗ ${b.name}: ${(e as Error).message}`); continue; }
    done[b.id] = out;
    writeFileSync(OUT, JSON.stringify(done));
    console.log(`  ✓ ${b.name} (${out.length})`);
  }
}));
console.log(`${Object.keys(done).length} of ${books.length} books titled`);
