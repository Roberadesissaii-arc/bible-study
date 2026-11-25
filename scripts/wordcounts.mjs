// Counts words per chapter in the imported WEB text → src/data/word-counts.json (used by the reading planner).
import { readFileSync, writeFileSync } from "node:fs";
const books = JSON.parse(readFileSync("src/data/books.json", "utf8"));
const out = {};
for (const b of books) {
  const d = JSON.parse(readFileSync(`public/data/web/${b.id}.json`, "utf8"));
  out[b.id] = d.chapters.map((ch) => ch.blocks.reduce((n, bl) => n + (bl.s ?? []).filter((s) => s.v > 0).reduce((m, s) => m + s.t.replace(/⟦\d+⟧/g, "").split(/\s+/).filter(Boolean).length, 0), 0));
}
writeFileSync("src/data/word-counts.json", JSON.stringify(out));
const total = Object.values(out).flat().reduce((a, b) => a + b, 0);
console.log(`${Object.keys(out).length} books, ${total} words`);
