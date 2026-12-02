// The database lists the plans that may have public view counts (supabase/migrations/20261207000000_plan_views_private.sql,
// published_plans). A plan added to the app but not to that list would simply never be counted, so this fails until it is
// added (with a new migration). Personal plans ("my-…") can never be in it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/content/plans";

const sql = readFileSync(join(__dirname, "..", "supabase", "migrations", "20261207000000_plan_views_private.sql"), "utf8");
const seeded = (() => {
  const block = sql.slice(sql.indexOf("insert into public.published_plans"), sql.indexOf("on conflict (plan_id) do nothing"));
  return [...block.matchAll(/\('([a-z0-9-]+)'\)/g)].map((m) => m[1]);
})();

describe("published plans for view counts", () => {
  it("every built-in plan is in the database's published list, and nothing else is", () => {
    expect([...seeded].sort()).toEqual(PLANS.map((p) => p.id).sort());
  });
  it("no personal (my-) id is published, and every id has the shape the database accepts", () => {
    for (const id of seeded) {
      expect(id.startsWith("my-")).toBe(false);
      expect(/^[a-z0-9][a-z0-9-]{0,78}$/.test(id)).toBe(true);
    }
  });
});
