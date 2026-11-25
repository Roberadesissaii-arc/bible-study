// Builds web covers from the source artwork in assets/bible-covers/<Book_Name>.jpg
//   node scripts/covers.mjs
// Output: public/covers/<BOOKID>.webp (1200px wide), public/covers/thumb/<BOOKID>.webp (560px) and src/data/covers.json (which books have art).
// Needs ffmpeg on PATH. Titles are drawn by the app, so source art should ideally contain no text.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "assets", "bible-covers");
const out = join(root, "public", "covers");
mkdirSync(join(out, "thumb"), { recursive: true });
const books = JSON.parse(readFileSync(join(root, "src", "data", "books.json"), "utf8"));
const byName = new Map(books.map((b) => [b.name.toLowerCase(), b.id]));

// one source file may cover several books (e.g. "1_2_&_3_John.jpg")
const special = { "1 2 & 3 john": ["1JN", "2JN", "3JN"] };
const map = {};
for (const f of readdirSync(src).filter((x) => /\.(jpe?g|png|webp)$/i.test(x))) {
  const key = f.replace(/\.[^.]+$/, "").replace(/_/g, " ").toLowerCase();
  const ids = special[key] ?? (byName.has(key) ? [byName.get(key)] : []);
  if (!ids.length) { console.warn("no book for", f); continue; }
  const target = join(out, `${ids[0]}.webp`);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=1200:-2", "-c:v", "libwebp", "-quality", "78", target]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=560:-2", "-c:v", "libwebp", "-quality", "74", join(out, "thumb", `${ids[0]}.webp`)]);
  for (const id of ids) map[id] = ids[0];
}
const missing = books.filter((b) => !map[b.id]).map((b) => b.name);
writeFileSync(join(root, "src", "data", "covers.json"), JSON.stringify(map, null, 1));
console.log(`covers: ${Object.keys(map).length}/66 books`, missing.length ? `missing: ${missing.join(", ")}` : "");
if (!existsSync(out)) process.exit(1);
