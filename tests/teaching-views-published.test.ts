// The database lists the teachings that may have view counts (supabase/migrations/20261209000000_teaching_views.sql,
// published_teachings). A teaching added to the app but not to that list would never be counted, so this fails until
// it is added (with a new migration).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEACHINGS } from "@/content/teachings";
import { HELD_TEACHINGS } from "@/content/media-holds";
import { TEACHING_OPENS } from "@/content/teaching-schedule";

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

// Audit F07: the database refuses a view for a held teaching or one not open yet, from published_teachings.held and
// .available_at. Every migration's updates of those columns, applied in order, must give exactly the code's holds and
// schedule; a new hold, schedule or release needs a migration with lines of the same form.
describe("the database knows which teachings are held or not open yet", () => {
  const dir = join(__dirname, "..", "supabase", "migrations");
  const held = new Map<string, boolean>(), opens = new Map<string, string | null>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    const text = readFileSync(join(dir, f), "utf8");
    for (const m of text.matchAll(/update public\.published_teachings set held = (true|false) where teaching_id = '([a-z0-9-]+)';/g)) held.set(m[2], m[1] === "true");
    for (const m of text.matchAll(/update public\.published_teachings set available_at = (null|'([^']+)') where teaching_id = '([a-z0-9-]+)';/g)) opens.set(m[3], m[2] ?? null);
  }
  it("held in the database exactly when held in media-holds.ts", () => {
    const db = [...held].filter(([, h]) => h).map(([id]) => id).sort();
    expect(db).toEqual([...HELD_TEACHINGS].sort());
  });
  it("opening times in the database match teaching-schedule.ts", () => {
    const db = Object.fromEntries([...opens].filter(([, at]) => at !== null));
    expect(Object.keys(db).sort()).toEqual(Object.keys(TEACHING_OPENS).sort());
    for (const [id, at] of Object.entries(TEACHING_OPENS)) expect(Date.parse(db[id]!), id).toBe(Date.parse(at));
  });
});
