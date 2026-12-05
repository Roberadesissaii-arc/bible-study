// Is the release that carries each scheduled teaching live before it opens? (audit F04)
// A teaching opens only if the running build lists it (src/content/teaching-schedule.ts is in the build), so a release
// deployed after the opening time opens it late and announces it late. Run by the uptime workflow against the live site:
//   node scripts/schedule-live-check.mjs https://bibleever.com
// Fails (exit 1) when a teaching in this checkout opens within LEAD hours (default 24) or has already opened, but the
// live server doesn't list it with the same time. Also fails when the live clock is more than 2 minutes off.
// A live server too old to have /api/schedule is a warning only. Reads nothing secret.
import { readFileSync } from "node:fs";

const site = (process.argv[2] ?? "https://bibleever.com").replace(/\/+$/, "");
const LEAD = Number(process.env.LEAD_HOURS ?? 24) * 3600_000;
const src = readFileSync(new URL("../src/content/teaching-schedule.ts", import.meta.url), "utf8");
const repo = Object.fromEntries([...src.matchAll(/"([a-z0-9-]+)":\s*\{\s*opens:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
if (!Object.keys(repo).length) { console.log("::error::no scheduled teachings found in teaching-schedule.ts (format changed?)"); process.exitCode = 1; }

const sentAt = Date.now();
const r = await fetch(`${site}/api/schedule`, { headers: { "cache-control": "no-cache" }, signal: AbortSignal.timeout(20_000) }).catch((e) => ({ ok: false, status: 0, error: e }));
const gotAt = Date.now();
if (!r.ok) {
  const why = r.status ? `answered ${r.status}` : `didn't answer (${r.error?.message})`;
  console.log(`::warning title=Schedule check skipped::${site}/api/schedule ${why}; the live release may predate it`);
} else if (!check(await r.json())) process.exitCode = 1;

/** true when every teaching opening soon is live with the same time and the server's clock is right */
function check(live) {
  let good = true;
  const skew = live.now - (sentAt + gotAt) / 2;
  if (Math.abs(skew) > 120_000) { console.log(`::error title=Server clock is off::the live server's clock is ${Math.round(skew / 1000)} s off`); good = false; }
  for (const [id, opens] of Object.entries(repo)) {
    const at = Date.parse(opens), soon = at - gotAt < LEAD;
    const there = live.opens?.[id];
    if (there && Date.parse(there) === at) { console.log(`ok   ${id} (opens ${opens}) is in the live release`); continue; }
    const what = there ? `the live release says it opens ${there}, this branch says ${opens}` : `the live release doesn't have it`;
    if (soon) { console.log(`::error title=Deploy before ${id} opens::${id} opens ${opens} but ${what}. Deploy the release that carries it.`); good = false; }
    else console.log(`later ${id} (opens ${opens}): ${what}; deploy it more than ${LEAD / 3600_000} h before it opens`);
  }
  return good;
}
