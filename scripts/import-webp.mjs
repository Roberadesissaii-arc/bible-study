// Repeatable import of the World English Bible, 66-book edition (WEBP), from eBible.org.
//   node scripts/import-webp.mjs            (download if missing, then parse + validate)
//   node scripts/import-webp.mjs --refresh  (force re-download)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync, strFromU8 } from "fflate";
import { parseUsfm } from "./usfm.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_URL = "https://ebible.org/Scriptures/engwebp_usfm.zip";
const zipPath = join(root, "data", "source", "engwebp_usfm.zip");
const outDir = join(root, "public", "data", "web");
const books = JSON.parse(readFileSync(join(root, "src", "data", "books.json"), "utf8"));

mkdirSync(dirname(zipPath), { recursive: true });
mkdirSync(outDir, { recursive: true });
if (!existsSync(zipPath) || process.argv.includes("--refresh")) {
  console.log("downloading", SOURCE_URL);
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error("download failed: " + res.status);
  writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
}
const zipBytes = readFileSync(zipPath);
const sha256 = createHash("sha256").update(zipBytes).digest("hex");
const files = unzipSync(new Uint8Array(zipBytes));
const byId = {};
for (const name of Object.keys(files)) {
  const m = name.match(/^\d+-([0-9A-Z]{3})engwebp\.usfm$/);
  if (m) byId[m[1]] = name;
}
const copr = files["copr.htm"] ? strFromU8(files["copr.htm"]) : "";
const stable = (copr.match(/(\d{4} stable text edition)/) ?? [])[1] ?? "unknown";

const problems = [];
const unknown = new Map();
let totalVerses = 0;
let totalChapters = 0;
const perBook = {};
const verseCounts = {};

for (const b of books) {
  const fname = byId[b.id];
  if (!fname) { problems.push(`missing file for ${b.id}`); continue; }
  const { chapters } = parseUsfm(strFromU8(files[fname]), { unknown });
  if (chapters.length !== b.chapters) problems.push(`${b.id}: expected ${b.chapters} chapters, got ${chapters.length}`);
  chapters.forEach((c, i) => { if (c.n !== i + 1) problems.push(`${b.id}: chapter sequence broken at index ${i} (n=${c.n})`); });
  let vcount = 0;
  for (const c of chapters) {
    const seen = new Set();
    for (const bl of c.blocks) for (const s of bl.s ?? []) if (s.v > 0) seen.add(s.v);
    const max = Math.max(...seen);
    for (let v = 1; v <= max; v++) if (!seen.has(v)) problems.push(`${b.id} ${c.n}: verse ${v} absent (versification note; verses 1..${max})`);
    vcount += seen.size;
    for (const bl of c.blocks) for (const s of bl.s ?? []) if (/\\|\|strong/.test(s.t)) problems.push(`${b.id} ${c.n}:${s.v} leftover markup`);
  }
  verseCounts[b.id] = chapters.map((c) => Math.max(...c.blocks.flatMap((bl) => (bl.s ?? []).map((x) => x.v))));
  perBook[b.id] = { chapters: chapters.length, verses: vcount };
  totalVerses += vcount;
  totalChapters += chapters.length;
  writeFileSync(join(outDir, `${b.id}.json`), JSON.stringify({ id: b.id, chapters }));
}

const manifest = {
  edition: {
    id: "eng-webp",
    ebibleId: "engwebp",
    name: "World English Bible",
    abbreviation: "WEB",
    variant: "66-book protocanon edition (WEBP)",
    language: "en",
    locale: "en-US",
    direction: "ltr",
    license: "Public Domain (the name “World English Bible” is a trademark of eBible.org)",
    publisher: "eBible.org",
    sourceUrl: SOURCE_URL,
    detailsUrl: "https://ebible.org/engwebp/",
    textVersion: stable,
  },
  importedFrom: { file: "engwebp_usfm.zip", sha256, bytes: zipBytes.length },
  counts: { books: books.length, chapters: totalChapters, verses: totalVerses },
  perBook,
  unhandledMarkers: Object.fromEntries(unknown),
  notes: problems,
};
writeFileSync(join(root, "src", "data", "web-manifest.json"), JSON.stringify(manifest, null, 1));
writeFileSync(join(root, "src", "data", "verse-counts.json"), JSON.stringify(verseCounts));
console.log(`books ${books.length}, chapters ${totalChapters}, verses ${totalVerses}`);
console.log("unhandled markers:", Object.fromEntries(unknown));
console.log(problems.length ? "notes:\n " + problems.slice(0, 40).join("\n ") : "no structural notes");
const hard = problems.filter((p) => /missing file|chapters|sequence|leftover/.test(p));
if (hard.length) { console.error("HARD FAILURES:", hard); process.exit(1); }
