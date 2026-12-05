// The owner's takedown tool for generated media (audit F13). Runs on the owner's computer with the Supabase secret key.
//   npx tsx --tsconfig tsconfig.app.json scripts/media-takedown.mts --reports            list reports (newest first)
//   npx tsx --tsconfig tsconfig.app.json scripts/media-takedown.mts <url> [--yes]        take one item down
// <url> is a reported address, e.g. /api/voice/<hash>.mp3 or /api/plan-image/u/<owner>/my-…  Without --yes it only
// shows what would be removed. With --yes it deletes the stored file (new viewers get 404; a browser that already
// cached the file may keep showing it until its cache expires) and records the takedown in server_records.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { REPORTABLE } from "../server/media";
import { s3ConfigFrom, s3Store } from "../server/s3-store";
import { supabaseMedia } from "../server/supabase-runtime";

function env(): Record<string, string> {
  const out: Record<string, string> = {};
  try { for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) out[m[1]] = m[2].trim(); } } catch { /* host env only */ }
  for (const [k, v] of Object.entries(process.env)) if (v) out[k] = v;
  return out;
}
const e = env();
const secret = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
if (!e.SUPABASE_URL || !secret) { console.error("needs SUPABASE_URL and SUPABASE_SECRET_KEY"); process.exit(2); }
const db = createClient(e.SUPABASE_URL, secret, { auth: { persistSession: false } });
const args = process.argv.slice(2);

if (args.includes("--reports")) {
  const { data, error } = await db.from("server_records").select("key, value, at").like("key", "media-report/%").order("at", { ascending: false }).limit(100);
  if (error) { console.error(error.message); process.exit(1); }
  for (const r of data ?? []) console.log(`${r.at}  ${(r.value as { path: string }).path}  — ${(r.value as { reason?: string }).reason || "(no reason)"}`);
  console.log(`${data?.length ?? 0} report(s)`);
  process.exit(0);
}

const target = args.find((a) => !a.startsWith("--"));
let path = "";
try { path = new URL(target ?? "", "http://x").pathname; } catch { /* invalid */ }
if (!REPORTABLE.test(path)) { console.error("give a reported address: /api/voice/<hash>.mp3 or /api/plan-image/[u/<owner>/]my-…"); process.exit(2); }
// the same store the server uses (Supabase Storage, or R2 when MEDIA_STORE=s3)
const s3 = s3ConfigFrom(e);
const media = s3 ? s3Store(s3) : supabaseMedia(db);
let files: string[] = [];
if (path.startsWith("/api/voice/")) files = [`voice/${path.slice("/api/voice/".length)}`];
else {
  const rest = path.slice("/api/plan-image/".length); // u/<owner>/<id> or <id>
  const dir = rest.includes("/") ? `plan-images/${rest.slice(0, rest.lastIndexOf("/"))}` : "plan-images";
  const id = rest.split("/").pop()!;
  files = (await media.list(dir)).filter((name) => name.replace(/\.(jpg|png|webp)$/, "") === id).map((name) => `${dir}/${name}`);
}
if (!files.length) { console.log("nothing stored at that address"); process.exit(0); }
console.log(`would remove: ${files.join(", ")}`);
if (!args.includes("--yes")) { console.log("dry run — add --yes to remove"); process.exit(0); }
try { await media.remove(files); } catch (err) { console.error((err as Error).message); process.exit(1); }
await db.from("server_records").upsert({ key: `media-takedown/${new Date().toISOString()}`, value: { path, files }, at: new Date().toISOString() });
console.log(`removed ${files.length} file(s)`);
