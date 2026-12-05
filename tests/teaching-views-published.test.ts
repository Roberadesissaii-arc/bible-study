// The database lists the teachings that may have view counts (supabase/migrations/20261209000000_teaching_views.sql,
// published_teachings). A teaching added to the app but not to that list would never be counted, so this fails until
// it is added (with a new migration).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEACHINGS } from "@/content/teachings";

const sql = readFileSync(join(__dirname, "..", "supabase", "migrations", "20261209000000_teaching_views.sql"), "utf8");
const seeded = (() => {
  const block = sql.slice(sql.indexOf("insert into public.published_teachings"), sql.indexOf("on conflict (teaching_id) do nothing"));
  return [...block.matchAll(/\('([a-z0-9-]+)'\)/g)].map((m) => m[1]);
})();

describe("published teachings for view counts", () => {
  it("every teaching shown in the app is in the database's published list", () => {
    for (const t of TEACHINGS) expect(seeded, t.id).toContain(t.id);
  });
  it("every listed id has the shape the database accepts, once", () => {
    expect(new Set(seeded).size).toBe(seeded.length);
    for (const id of seeded) expect(/^[a-z0-9][a-z0-9-]{0,78}$/.test(id), id).toBe(true);
  });
});
