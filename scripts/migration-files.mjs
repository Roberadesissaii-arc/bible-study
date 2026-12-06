// The migration files and their history rules, shared by every runner and by the tests.
//   files     the *.sql files in supabase/migrations, in name order (that is the order they apply in)
//   renames   current name → earlier names it was recorded under somewhere (supabase/migration-renames.txt)
//   problems  reasons a runner must stop: two files with one version, a rename pointing at a missing file, or a stale
//             copy of a renamed file still in the folder
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function readMigrations(root = "supabase") {
  const dir = join(root, "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const renames = new Map();
  const list = join(root, "migration-renames.txt");
  if (existsSync(list)) {
    for (const line of readFileSync(list, "utf8").split(/\r?\n/)) {
      const t = line.trim(); if (!t || t.startsWith("#")) continue;
      const [now, before, extra] = t.split(/\s+/);
      if (!before || extra) throw new Error(`migration-renames.txt: expected "<current> <earlier>", got "${t}"`);
      renames.set(now, [...(renames.get(now) ?? []), before]);
    }
  }
  const problems = [];
  const versions = new Map();
  for (const f of files) { const v = f.slice(0, 14); versions.set(v, [...(versions.get(v) ?? []), f]); }
  for (const l of versions.values()) if (l.length > 1) problems.push(`two migrations share a version; rename one first: ${l.join("  and  ")}`);
  for (const [now, before] of renames) {
    if (!files.includes(now)) problems.push(`migration-renames.txt names ${now}, which isn't in supabase/migrations`);
    for (const b of before) if (files.includes(b)) problems.push(`${b} was renamed to ${now}; delete the old copy from supabase/migrations`);
  }
  return { files, renames, problems };
}

/** Whether a database whose history holds `recorded` (a set of file names) has applied `file`. */
export const isApplied = (file, recorded, renames) => recorded.has(file) || (renames.get(file) ?? []).some((b) => recorded.has(b));
