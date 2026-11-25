// Generates illustrated artwork with xAI's image API (grok-imagine-image-2.0).
//   node scripts/generate-images.mjs acts16-map      (one image)
// Needs XAI_API_KEY in the environment or in .env.local (never committed). Output goes to public/art/.
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(root, ".env.local");
const key = process.env.XAI_API_KEY || (existsSync(envFile) ? (readFileSync(envFile, "utf8").match(/^XAI_API_KEY=(.+)$/m)?.[1] ?? "").trim() : "");
if (!key) { console.error("XAI_API_KEY is not set (add it to .env.local)"); process.exit(1); }

export const BRIEFS = {
  "acts16-map": {
    aspect_ratio: "16:9", resolution: "2k",
    prompt:
      "A beautiful hand-painted illustrated map, seen from directly above, of the northeastern Mediterranean as in the first century: " +
      "northern Greece (Macedonia and Thrace) along the top-left, the northern Aegean Sea with the islands of Samothrace, Thasos and Lemnos, " +
      "the narrow Dardanelles strait and the Sea of Marmara at the top centre, and the whole of western and central Anatolia (Asia Minor) filling the right half, " +
      "with the Taurus mountains along its south and the Mediterranean coast at the bottom right. Geographically accurate coastlines and island shapes. " +
      "Style: warm parchment land with soft painted relief shading for hills and mountains, gentle olive-green lowlands, rivers as thin blue lines, " +
      "the sea in calm grey-blue with faint engraved wave lines, a thin decorative border. Quiet, elegant, museum-quality cartography. " +
      "Absolutely no text, no labels, no letters, no numbers, no compass rose, no cities, no roads, no route lines, no legend.",
  },
  "israel-map": { aspect_ratio: "3:4", resolution: "2k", prompt: "A hand-painted illustrated map of the ancient land of Israel, north at the top: the Mediterranean coast along the left with the coastal plain, the Sea of Galilee in the upper middle, the Jordan River flowing south from it to the Dead Sea in the lower middle, the central hill country west of the Jordan, the Judean wilderness sloping down to the western shore of the Dead Sea, the Negev desert at the bottom, and the plateau of Moab and Gilead east of the Jordan and Dead Sea on the right." + " Style: warm parchment land with soft painted relief shading for hills and mountains, gentle olive-green lowlands and river valleys, rivers as thin blue lines, the sea and lakes in calm grey-blue with faint engraved wave lines, a thin decorative border. Quiet, elegant, museum-quality hand-painted cartography seen from directly above. Geographically accurate coastlines, lakes and rivers. Absolutely no text, no labels, no letters, no numbers, no compass rose, no cities, no roads, no route lines, no legend." },
  "crescent-map": { aspect_ratio: "16:9", resolution: "2k", prompt: "A hand-painted illustrated map of the ancient Near East, north at the top: the Persian Gulf at the lower right, the Tigris and Euphrates rivers running from the mountains of southern Anatolia at the top down through Mesopotamia to the Gulf, the Syrian desert in the middle, the eastern Mediterranean coast and the land of Canaan on the left, the Sinai peninsula and the Nile delta and Nile valley of Egypt at the lower left, and the northern Red Sea gulfs below Sinai." + " Style: warm parchment land with soft painted relief shading for hills and mountains, gentle olive-green lowlands and river valleys, rivers as thin blue lines, the sea and lakes in calm grey-blue with faint engraved wave lines, a thin decorative border. Quiet, elegant, museum-quality hand-painted cartography seen from directly above. Geographically accurate coastlines, lakes and rivers. Absolutely no text, no labels, no letters, no numbers, no compass rose, no cities, no roads, no route lines, no legend." },
  "exodus-map": { aspect_ratio: "3:4", resolution: "2k", prompt: "A hand-painted illustrated map, north at the top, of the Nile delta of Egypt at the upper left, the whole Sinai peninsula in the centre bounded by the Gulf of Suez on its west and the Gulf of Aqaba on its east, the northern Red Sea at the bottom, the Mediterranean coast across the top, the Negev and the southern end of the Dead Sea at the upper right, and rugged granite mountains in the south of Sinai." + " Style: warm parchment land with soft painted relief shading for hills and mountains, gentle olive-green lowlands and river valleys, rivers as thin blue lines, the sea and lakes in calm grey-blue with faint engraved wave lines, a thin decorative border. Quiet, elegant, museum-quality hand-painted cartography seen from directly above. Geographically accurate coastlines, lakes and rivers. Absolutely no text, no labels, no letters, no numbers, no compass rose, no cities, no roads, no route lines, no legend." },
};

async function generate(id) {
  const b = BRIEFS[id];
  if (!b) throw new Error(`unknown image id ${id}`);
  const res = await fetch("https://api.x.ai/v1/images/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: "grok-imagine-image-2.0", prompt: b.prompt, aspect_ratio: b.aspect_ratio, resolution: b.resolution, quality: "medium", response_format: "b64_json", n: 1 }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`xAI ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
  const b64 = body.data?.[0]?.b64_json;
  if (!b64) throw new Error("no image in response");
  const outDir = join(root, "public", "art");
  mkdirSync(outDir, { recursive: true });
  const raw = join(root, "assets", "art", `${id}.jpg`); mkdirSync(dirname(raw), { recursive: true });
  writeFileSync(raw, Buffer.from(b64, "base64"));
  console.log("saved (convert to public/art/<id>.webp with ffmpeg)", raw, Math.round(Buffer.from(b64, "base64").length / 1024) + " KB");
}

for (const id of process.argv.slice(2)) await generate(id);
