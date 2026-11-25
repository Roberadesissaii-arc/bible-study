// Builds web portraits from assets/characters/<Title>.png → public/people/<id>.webp (1200px) and thumb/<id>.webp (480px).
//   node scripts/people.mjs        (needs ffmpeg)
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "assets", "characters");
const out = join(root, "public", "people");
mkdirSync(join(out, "thumb"), { recursive: true });

// file title → character id (see src/content/characters.ts)
const MAP = {
  "Abel with Lamb": "abel", "Abraham Under": "abraham", "Adam Beyond": "adam", "Cain with": "cain", "Daniel in": "daniel",
  "David the Shepherd": "david", "Elijah at": "elijah", "Esther Before": "esther", "Eve in": "eve", "Jacob": "jacob",
  "Jonah After": "jonah", "Joseph": "joseph", "Joshua Surveys": "joshua", "Mary Magdalene": "mary-magdalene", "Mary cradles": "mary",
  "Matthew at": "matthew", "Moses Before": "moses", "Noah and": "noah", "Paul Writing": "paul", "Simon Peter": "peter",
  "Balaam": "balaam", "Deborah": "deborah", "Goliath": "goliath", "Isaiah": "isaiah", "Job's Wife": "jobs-wife", "Job Listening": "job", "John the Baptist": "john-baptist",
  "King Saul": "saul", "Lazarus": "lazarus", "Martha": "martha", "Miriam": "miriam", "Samson": "samson", "Solomon": "solomon",
  "Abigail": "abigail", "Abital": "abital", "Absalom": "absalom", "Adonijah": "adonijah", "Ahinoam": "ahinoam", "Amnon": "amnon", "Asher": "asher",
  "Bathsheba": "bathsheba", "Benjamin": "benjamin", "Bilhah": "bilhah", "Dan on": "dan", "Eglah": "eglah", "Ephraim": "ephraim", "Gad at": "gad",
  "Hagar": "hagar", "Haggith": "haggith", "Isaac": "isaac", "Ishmael": "ishmael", "Issachar": "issachar", "Judah": "judah", "Keturah": "keturah",
  "Leah": "leah", "Levi": "levi", "Maacah": "maacah", "Manasseh": "manasseh", "Michal": "michal", "Naphtali": "naphtali", "Rachel": "rachel",
  "Rebekah": "rebekah", "Reuben": "reuben", "Sarah": "sarah", "Simeon": "simeon", "Tamar": "tamar", "Zebulun": "zebulun", "Zilpah": "zilpah",
  "Aaron": "aaron", "Asenath": "asenath", "Boaz": "boaz", "Dinah": "dinah", "Elisha": "elisha", "Esau": "esau", "Gideon": "gideon", "Hannah": "hannah",
  "Naomi": "naomi", "Rahab": "rahab", "Ruth": "ruth", "Samuel": "samuel", "Zipporah": "zipporah",
  "Andrew": "andrew", "James son": "james", "John son": "john", "Philip": "philip", "Thomas": "thomas", "Judas Iscariot": "judas",
  "Simon the Zealot": "simon-zealot", "Nathanael": "nathanael", "Thaddaeus": "thaddaeus", "Nimrod": "nimrod",
};
let n = 0;
for (const f of readdirSync(src).filter((x) => /\.(png|jpe?g|webp)$/i.test(x))) {
  const key = Object.keys(MAP).find((k) => f.startsWith(k));
  if (!key) { console.warn("no character for", f); continue; }
  const id = MAP[key];
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=1200:-2", "-c:v", "libwebp", "-quality", "80", join(out, `${id}.webp`)]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(src, f), "-vf", "scale=480:-2", "-c:v", "libwebp", "-quality", "76", join(out, "thumb", `${id}.webp`)]);
  n++;
}
console.log(`portraits: ${n}`);
