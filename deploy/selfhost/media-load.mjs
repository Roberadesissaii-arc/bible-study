// Loads a folder of media into this install's own Storage (bucket `media`), through the Storage API so every file gets
// its database row and content type. Runs in a throwaway container on bibleever_net (see README, "Media"):
//   docker run --rm --network bibleever_net --env-file .env -v <seed>:/seed:ro -v $PWD/media-load.mjs:/load.mjs:ro \
//     node:24.22.3-bookworm-slim node /load.mjs
// <seed> holds media/<path> and types.json ({ path: content type }). Existing files are replaced (upsert). Prints counts only.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
const KEY = process.env.SERVICE_ROLE_KEY;
if (!KEY) throw new Error("SERVICE_ROLE_KEY is not set");
const BASE = "http://bibleever-storage:5000/object/media";
const types = JSON.parse(readFileSync("/seed/types.json", "utf8"));
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else files.push(relative("/seed/media", p)); } })("/seed/media");
let done = 0, bytes = 0; const bad = [];
const queue = [...files];
async function put(path) {
  const body = readFileSync(join("/seed/media", path));
  const type = types[path] || (path.endsWith(".json") ? "application/json" : path.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream");
  for (let a = 0; a < 3; a++) {
    const r = await fetch(`${BASE}/${path.split("/").map(encodeURIComponent).join("/")}`, {
      method: "POST", body,
      headers: { Authorization: `Bearer ${KEY}`, "content-type": type, "x-upsert": "true", "cache-control": "max-age=3600" },
    }).catch((e) => e);
    if (r instanceof Response && r.ok) { done++; bytes += body.length; return; }
    if (a === 2) bad.push(`${path} ${r instanceof Response ? r.status + " " + (await r.text()).slice(0, 120) : r.message}`);
    await new Promise((ok) => setTimeout(ok, 1000 * (a + 1)));
  }
}
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await put(queue.shift()); }));
console.log(`loaded ${done} of ${files.length} files (${(bytes / 1048576).toFixed(0)} MB) into media; ${bad.length} failed`);
for (const b of bad.slice(0, 20)) console.log("  failed:", b);
process.exit(bad.length ? 1 : 0);
