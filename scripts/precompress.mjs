// Writes .br and .gz copies of the built text files (JS, CSS, HTML, JSON, SVG…) in dist/, so the hosted server can
// send them compressed without spending CPU per request. Run by `npm run build` after `vite build`.
//   node scripts/precompress.mjs [dir]
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const dir = process.argv[2] ?? "dist";
const EXT = new Set([".html", ".js", ".mjs", ".css", ".json", ".svg", ".txt", ".xml", ".webmanifest"]);
let files = 0, before = 0, after = 0;
function walk(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name), s = statSync(p);
    if (s.isDirectory()) { walk(p); continue; }
    if (!EXT.has(extname(name)) || s.size < 1024) continue;
    const data = readFileSync(p);
    const br = brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
    const gz = gzipSync(data, { level: 9 });
    if (br.length < data.length) writeFileSync(p + ".br", br);
    if (gz.length < data.length) writeFileSync(p + ".gz", gz);
    files++; before += data.length; after += br.length;
  }
}
walk(dir);
console.log(`[precompress] ${files} files: ${(before / 1024).toFixed(0)} kB → ${(after / 1024).toFixed(0)} kB brotli`);
