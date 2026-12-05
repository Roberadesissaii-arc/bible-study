// Copies the production media into an S3-compatible bucket (Cloudflare R2) and checks every file (audit F02).
// Nothing is ever deleted from Supabase Storage. Without --yes it only shows the plan.
//
//   npx tsx --tsconfig tsconfig.app.json scripts/media-migrate.mts --from supabase \
//       --from dir:E:/bibleever-selfhost/media-seed/media --from dir:E:/bible-study-media-backup/2026-12-05/media \
//       [--manifest <file>] [--prune] [--yes]
//   npx tsx --tsconfig tsconfig.app.json scripts/media-migrate.mts --reverse [--yes]     (R2 → Supabase, for a rollback)
//
// Settings come from .env.local and the environment: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY
// (S3_REGION, default "auto") for the bucket; SUPABASE_URL and SUPABASE_SECRET_KEY for Supabase.
// Sources are layered: a later --from wins over an earlier one. With --from supabase, Supabase's own list decides what
// exists (a local copy of something taken down since is never brought back), a local copy is used only when its size
// matches (and its MD5 matches Supabase's ETag where that is an MD5), and anything else is downloaded from Supabase.
// Local copies save Supabase egress. Each copy is checked afterwards: same size, and the bucket's ETag is its MD5.
// Running it again copies only what is missing or different, so it can be repeated just before switching over.
// --prune removes from the BUCKET (never from Supabase) files that Supabase no longer has, e.g. after a takedown.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { s3ConfigFrom, s3Store } from "../server/s3-store";
import { supabaseMedia } from "../server/supabase-runtime";

function env(): Record<string, string> {
  const out: Record<string, string> = {};
  try { for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) out[m[1]] = m[2].trim(); } } catch { /* host env only */ }
  for (const [k, v] of Object.entries(process.env)) if (v) out[k] = v;
  return out;
}
const args = process.argv.slice(2);
const flag = (f: string) => args.includes(f);
const values = (f: string) => args.flatMap((a, i) => (a === f && args[i + 1] ? [args[i + 1]] : []));
const e = env();
const yes = flag("--yes");
const s3cfg = s3ConfigFrom({ ...e, MEDIA_STORE: "s3" })!;
const bucket = s3Store(s3cfg);
const secret = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
const sb = e.SUPABASE_URL && secret ? createClient(e.SUPABASE_URL, secret, { auth: { persistSession: false } }) : null;
const md5 = (b: Buffer) => createHash("md5").update(b).digest("hex");
const TYPES: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", flac: "audio/flac", json: "application/json", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", txt: "text/plain" };
const typeOf = (p: string) => TYPES[p.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;

interface Source { size: number; md5?: string; from: string; read(): Promise<Buffer> }

/** every object in the Supabase bucket, with size and (usually MD5) ETag */
async function supabaseList() {
  const out = new Map<string, { size: number; etag: string; type: string }>();
  const walk = async (dir: string): Promise<void> => {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await sb!.storage.from("media").list(dir, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new Error(`supabase list ${dir}: ${error.message}`);
      for (const f of data ?? []) {
        const path = dir ? `${dir}/${f.name}` : f.name;
        if (f.id === null) await walk(path);
        else out.set(path, { size: Number(f.metadata?.size ?? -1), etag: String(f.metadata?.eTag ?? "").replace(/"/g, ""), type: String(f.metadata?.mimetype ?? "") });
      }
      if ((data ?? []).length < 1000) break;
    }
  };
  await walk("");
  return out;
}
function dirFiles(root: string) {
  const out = new Map<string, string>();
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else out.set(relative(root, p).split("\\").join("/"), p); } };
  walk(root);
  return out;
}
async function pool<T>(items: T[], n: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

console.log(`bucket: ${new URL(s3cfg.endpoint).host} / ${s3cfg.bucket}${sb ? `   supabase: ${new URL(e.SUPABASE_URL).host}` : ""}`);

if (flag("--reverse")) {
  // rollback: bring back to Supabase anything the bucket has that Supabase lacks or holds differently
  if (!sb) { console.error("--reverse needs SUPABASE_URL and SUPABASE_SECRET_KEY"); process.exit(2); }
  const [have, inBucket] = [await supabaseList(), await bucket.listAll()];
  const todo = inBucket.filter((o) => have.get(o.path)?.size !== o.size);
  console.log(`bucket ${inBucket.length} files; ${todo.length} missing or different in Supabase (${mb(todo.reduce((s, o) => s + o.size, 0))})`);
  for (const o of todo.slice(0, 20)) console.log(`  ${o.path}`);
  if (!yes) { console.log("plan only — add --yes to copy"); process.exit(0); }
  const target = supabaseMedia(sb);
  let done = 0;
  await pool(todo, 4, async (o) => { const b = await bucket.get(o.path); if (!b) throw new Error(`gone from bucket: ${o.path}`); await target.put(o.path, b, typeOf(o.path)); done++; });
  console.log(`copied ${done} file(s) back to Supabase`);
  process.exit(0);
}

// 1. what should exist, and where each file can be read from
const fromArgs = values("--from");
if (!fromArgs.length) { console.error("give at least one --from supabase | --from dir:<folder>"); process.exit(2); }
const reference = fromArgs.includes("supabase") ? (sb ? await supabaseList() : (console.error("--from supabase needs SUPABASE_URL and SUPABASE_SECRET_KEY"), process.exit(2))) : null;
const sources = new Map<string, Source>();
const rejected: string[] = [];
if (reference) for (const [path, o] of reference) sources.set(path, { size: o.size, md5: /^[0-9a-f]{32}$/.test(o.etag) ? o.etag : undefined, from: "supabase", read: async () => { const b = await supabaseMedia(sb!).get(path); if (!b) throw new Error(`supabase download failed: ${path}`); return b; } });
for (const a of fromArgs.filter((f) => f.startsWith("dir:"))) {
  const root = a.slice(4);
  for (const [path, file] of dirFiles(root)) {
    const size = statSync(file).size, ref = reference?.get(path);
    if (reference && !ref) continue; // not in production (any more): never copied
    if (ref && ref.size !== size) { rejected.push(`${path} (size ${size} ≠ ${ref.size})`); continue; }
    const hash = md5(readFileSync(file));
    if (ref && /^[0-9a-f]{32}$/.test(ref.etag) && ref.etag !== hash) { rejected.push(`${path} (MD5 differs)`); continue; }
    sources.set(path, { size, md5: hash, from: `dir:${root}`, read: async () => readFileSync(file) });
  }
}

// 2. what the bucket already has
const inBucket = new Map((await bucket.listAll()).map((o) => [o.path, o]));
const todo = [...sources].filter(([path, s]) => { const b = inBucket.get(path); return !b || b.size !== s.size || (s.md5 && b.etag !== s.md5); });
const extra = reference ? [...inBucket.keys()].filter((p) => !reference.has(p)) : [];
const total = [...sources.values()].reduce((n, s) => n + s.size, 0);
const byFrom = new Map<string, number>();
for (const [, s] of todo) byFrom.set(s.from, (byFrom.get(s.from) ?? 0) + 1);
console.log(`${sources.size} files (${mb(total)}) should be in the bucket; it has ${inBucket.size}; ${todo.length} to copy (${mb(todo.reduce((n, [, s]) => n + s.size, 0))})`);
for (const [from, n] of byFrom) console.log(`  ${n} from ${from}`);
if (rejected.length) console.log(`${rejected.length} local copies don't match Supabase and are read from Supabase instead:\n  ${rejected.slice(0, 10).join("\n  ")}`);
if (extra.length) console.log(`${extra.length} file(s) in the bucket that Supabase no longer has${flag("--prune") ? " (will be removed from the bucket)" : " (keep; --prune removes them from the bucket)"}`);
if (!yes) { console.log("plan only — add --yes to copy"); process.exit(0); }

// 3. copy and check each
const manifest: Record<string, { bytes: number; md5: string; from: string }> = {};
const failed: string[] = [];
let done = 0;
await pool(todo, 4, async ([path, s]) => {
  try {
    const body = await s.read(), hash = md5(body);
    if (body.length !== s.size || (s.md5 && s.md5 !== hash)) throw new Error("read back differently from the source");
    await bucket.put(path, body, typeOf(path));
    const after = await bucket.stat(path);
    if (!after || after.size !== body.length || after.etag !== hash) throw new Error(`bucket has size ${after?.size}, ETag ${after?.etag}`);
    manifest[path] = { bytes: body.length, md5: hash, from: s.from };
    if (++done % 100 === 0) console.log(`  ${done}/${todo.length}`);
  } catch (err) { failed.push(`${path}: ${(err as Error).message}`); }
});
if (flag("--prune") && extra.length) { await bucket.remove(extra); console.log(`removed ${extra.length} file(s) from the bucket`); }

// 4. final comparison of the whole bucket against what should be there
const final = new Map((await bucket.listAll()).map((o) => [o.path, o]));
const missing = [...sources].filter(([path, s]) => final.get(path)?.size !== s.size).map(([p]) => p);
const out = values("--manifest")[0];
if (out) writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), bucket: s3cfg.bucket, copied: manifest, failed, missing }, null, 1));
console.log(`copied ${done}, failed ${failed.length}; bucket now ${final.size} files, ${missing.length} expected file(s) missing or wrong size`);
for (const f of failed.slice(0, 20)) console.log(`  FAILED ${f}`);
process.exit(failed.length || missing.length ? 1 : 0);
