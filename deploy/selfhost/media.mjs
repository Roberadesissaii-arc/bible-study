// Media between a Supabase project, local copies and this install's own Storage (bucket `media`). Plain Node, no packages.
// Runs through `./bibleever media …`, in a throwaway container on the install's network; prints counts, never a key.
//
//   list   [--source-env F] --manifest M      every object (path, size, ETag, type): the Supabase project's with
//                                              --source-env (SUPABASE_URL and SUPABASE_SECRET_KEY/SERVICE_ROLE_KEY),
//                                              otherwise this install's
//   copy   --manifest M [--seed DIR]… [--source-env F] [--report R] [--yes]
//          makes this install hold every object in the manifest. A local copy (--seed; a later one wins) is used when its
//          size matches and, where the ETag is an MD5, its MD5 does; anything else is downloaded from the source. Each
//          upload is read back and checked. Objects already present and identical are skipped, so it can run again
//          right before a switch-over. Never deletes anything anywhere. Without --yes it only shows the plan.
//   verify --manifest M [--report R] [--deep]
//          every object is here with the same size and checksum (--deep downloads each one and hashes the bytes).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const mode = args[0];
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const all = (f) => args.flatMap((a, i) => (a === f ? [args[i + 1]] : []));
const has = (f) => args.includes(f);
const md5 = (b) => createHash("md5").update(b).digest("hex");
const isMd5 = (e) => /^[0-9a-f]{32}$/.test(e ?? "");
const enc = (p) => p.split("/").map(encodeURIComponent).join("/");
const TYPES = { mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", flac: "audio/flac", json: "application/json", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", txt: "text/plain" };
const typeOf = (p, t) => t || TYPES[p.split(".").pop().toLowerCase()] || "application/octet-stream";
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;

function envFile(f) {
  const out = {};
  for (const l of readFileSync(f, "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) out[m[1]] = m[2].trim().replace(/^"(.*)"$/, "$1"); }
  return out;
}

// a Storage API: this install's (inside the network) or a Supabase project's (through its gateway)
function store(base, key) {
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  const call = async (path, init = {}, tries = 4) => {
    for (let a = 1; ; a++) {
      const r = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } }).catch((e) => e);
      if (r instanceof Response && (r.ok || r.status < 500)) return r;
      if (a >= tries) throw new Error(`${init.method ?? "GET"} ${path}: ${r instanceof Response ? r.status : r.message}`);
      await new Promise((ok) => setTimeout(ok, 1000 * a));
    }
  };
  return {
    async list() {
      const out = new Map();
      const walk = async (prefix) => {
        for (let offset = 0; ; offset += 1000) {
          const r = await call("/object/list/media", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: "name", order: "asc" } }) });
          if (!r.ok) throw new Error(`list ${prefix || "/"}: ${r.status} ${(await r.text()).slice(0, 120)}`);
          const rows = await r.json();
          for (const f of rows) {
            const path = prefix ? `${prefix}/${f.name}` : f.name;
            if (f.id === null) await walk(path);
            else out.set(path, { size: Number(f.metadata?.size ?? -1), etag: String(f.metadata?.eTag ?? "").replace(/"/g, ""), type: String(f.metadata?.mimetype ?? "") });
          }
          if (rows.length < 1000) break;
        }
      };
      await walk("");
      return out;
    },
    async get(path) {
      const r = await call(`/object/media/${enc(path)}`);
      if (!r.ok) throw new Error(`download ${path}: ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    },
    async put(path, body, type) {
      const r = await call(`/object/media/${enc(path)}`, { method: "POST", body, headers: { "content-type": type, "x-upsert": "true", "cache-control": "max-age=3600" } });
      if (!r.ok) throw new Error(`upload ${path}: ${r.status} ${(await r.text()).slice(0, 120)}`);
    },
  };
}

const KEY = process.env.SERVICE_ROLE_KEY;
if (!KEY) throw new Error("SERVICE_ROLE_KEY is not set");
const here = store("http://storage:5000", KEY);
function source() {
  const f = opt("--source-env"); if (!f) return null;
  const e = envFile(f), key = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
  if (!e.SUPABASE_URL || !key) throw new Error("--source-env needs SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)");
  return { name: new URL(e.SUPABASE_URL).host, api: store(`${e.SUPABASE_URL.replace(/\/$/, "")}/storage/v1`, key) };
}
const readManifest = () => {
  const f = opt("--manifest"); if (!f || !existsSync(f)) throw new Error("--manifest <file> is required (make one with: media list)");
  return new Map(Object.entries(JSON.parse(readFileSync(f, "utf8")).objects));
};
const readReport = () => { const f = opt("--report"); return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).md5 ?? {} : {}; };

if (mode === "list") {
  const src = source(), from = src ? src.name : "this install";
  const objects = await (src ? src.api : here).list();
  const f = opt("--manifest"); if (!f) throw new Error("--manifest <file> is required");
  writeFileSync(f, JSON.stringify({ listed: new Date().toISOString(), from, objects: Object.fromEntries([...objects].sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1));
  const bytes = [...objects.values()].reduce((s, o) => s + o.size, 0);
  console.log(`listed ${objects.size} objects (${mb(bytes)}) in ${from}; ${[...objects.values()].filter((o) => !isMd5(o.etag)).length} have a multipart ETag (checked by size and by the bytes copied)`);
} else if (mode === "copy") {
  const want = readManifest(), src = source(), seeds = all("--seed"), yes = has("--yes");
  const have = await here.list();
  const plan = { present: 0, seed: 0, download: 0, missing: 0 }, bytes = { seed: 0, download: 0 };
  const jobs = [];
  for (const [path, o] of want) {
    const h = have.get(path);
    if (h && h.size === o.size && (isMd5(o.etag) ? h.etag === o.etag : true) && (isMd5(o.etag) || readReport()[path] === h.etag)) { plan.present++; continue; }
    let from = null;
    for (const d of seeds) {
      const p = join(d, path);
      if (existsSync(p) && statSync(p).size === o.size) from = p; // later seeds win; the MD5 is checked when read
    }
    if (from) { plan.seed++; bytes.seed += o.size; } else if (src) { plan.download++; bytes.download += o.size; } else plan.missing++;
    jobs.push({ path, o, from });
  }
  console.log(`${want.size} objects: ${plan.present} already here, ${plan.seed} from local copies (${mb(bytes.seed)}), ${plan.download} to download from ${src?.name ?? "(no source)"} (${mb(bytes.download)}), ${plan.missing} with no source`);
  if (!yes) { console.log("plan only: add --yes to copy"); process.exit(plan.missing ? 1 : 0); }
  const report = { copied: new Date().toISOString(), md5: readReport() }, failed = [];
  let done = 0;
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const { path, o, from } = queue.shift();
      try {
        let body = from ? readFileSync(from) : null;
        if (body && isMd5(o.etag) && md5(body) !== o.etag) body = null; // the local copy differs: use the source's
        if (!body) { if (!src) throw new Error("no matching local copy and no source"); body = await src.api.get(path); }
        if (body.length !== o.size) throw new Error(`size ${body.length}, expected ${o.size}`);
        const sum = md5(body);
        if (isMd5(o.etag) && sum !== o.etag) throw new Error("MD5 differs from the source's ETag");
        await here.put(path, body, typeOf(path, o.type));
        const back = await here.get(path);
        if (md5(back) !== sum) throw new Error("read back differently");
        report.md5[path] = sum; done++;
      } catch (e) { failed.push(`${path}: ${e.message}`); }
    }
  }));
  if (opt("--report")) writeFileSync(opt("--report"), JSON.stringify(report, null, 1));
  console.log(`copied ${done} of ${jobs.length}; ${failed.length} failed`);
  for (const f of failed.slice(0, 20)) console.log(`  failed: ${f}`);
  process.exit(failed.length ? 1 : 0);
} else if (mode === "verify") {
  const want = readManifest(), have = await here.list(), known = readReport(), deep = has("--deep");
  const bad = []; let checked = 0, bytes = 0;
  for (const [path, o] of want) {
    const h = have.get(path);
    if (!h) { bad.push(`${path}: missing`); continue; }
    if (h.size !== o.size) { bad.push(`${path}: size ${h.size}, expected ${o.size}`); continue; }
    const expect = isMd5(o.etag) ? o.etag : known[path];
    if (deep) {
      const sum = md5(await here.get(path)); bytes += o.size;
      if (expect ? sum !== expect : false) { bad.push(`${path}: bytes differ`); continue; }
    } else if (expect && isMd5(h.etag) && h.etag !== expect) { bad.push(`${path}: checksum differs`); continue; }
    checked++;
  }
  const extra = [...have.keys()].filter((p) => !want.has(p));
  const unknown = [...want.values()].filter((o) => !isMd5(o.etag)).length - Object.keys(known).filter((p) => want.has(p) && !isMd5(want.get(p).etag)).length;
  console.log(`${checked} of ${want.size} objects match (size${deep ? ` and hashed bytes, ${mb(bytes)} read` : " and checksum"}); ${bad.length} problem(s); ${extra.length} here that the manifest doesn't list${unknown > 0 ? `; ${unknown} multipart object(s) checked by size only (give the copy --report)` : ""}`);
  for (const b of bad.slice(0, 30)) console.log(`  ${b}`);
  process.exit(bad.length ? 1 : 0);
} else {
  console.error("usage: media list|copy|verify (see the top of media.mjs)");
  process.exit(2);
}
