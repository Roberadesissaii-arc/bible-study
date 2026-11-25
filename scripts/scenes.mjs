// Builds web images for Bible scenes: assets/scenes/<id>.png → public/scenes/<id>.webp (1600px) and thumb/<id>.webp (640px).
//   node scripts/scenes.mjs        (needs ffmpeg). Files named <id>-2.png, <id>-3.png are extra views of the same scene.
// Unused near-duplicates and montage sheets are kept in assets/scenes/unused and are not published.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { dirname, join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "assets", "scenes");
const out = join(root, "public", "scenes");
mkdirSync(join(out, "thumb"), { recursive: true });
let n = 0;
for (const f of readdirSync(src).filter((x) => /\.(png|jpe?g|webp)$/i.test(x))) {
  const id = parse(f).name;
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=1600:-2", "-c:v", "libwebp", "-quality", "78", join(out, `${id}.webp`)]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=640:-2", "-c:v", "libwebp", "-quality", "74", join(out, "thumb", `${id}.webp`)]);
  n++;
}
console.log(`scenes: ${n}`);
