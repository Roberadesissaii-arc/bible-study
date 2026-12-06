// Migration files and history rules (Phase 3: the duplicate 20261211 version). Every runner reads the same rules
// (scripts/migration-files.mjs): no two files share a version, and a renamed file counts as applied where its earlier
// name was recorded, without rewriting history.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { isApplied, readMigrations } from "../scripts/migration-files.mjs";

function fixture(files: string[], renames = "") {
  const root = mkdtempSync(join(tmpdir(), "mig-"));
  mkdirSync(join(root, "migrations"));
  for (const f of files) writeFileSync(join(root, "migrations", f), "select 1;");
  if (renames) writeFileSync(join(root, "migration-renames.txt"), renames);
  return root;
}

describe("the repository's migrations", () => {
  const { files, renames, problems } = readMigrations("supabase");
  it("have no problems (unique versions, renames resolve, no stale copies)", () => {
    expect(problems).toEqual([]);
  });
  it("every version is unique", () => {
    const v = files.map((f: string) => f.slice(0, 14));
    expect(new Set(v).size).toBe(v.length);
  });
  it("production's recorded name for dashboard_audience counts as the renamed file", () => {
    const production = new Set(["20261211000000_grants_hardening.sql", "20261211000000_dashboard_audience.sql"]);
    expect(isApplied("20261214000000_dashboard_audience.sql", production, renames)).toBe(true);
    expect(isApplied("20261211000000_grants_hardening.sql", production, renames)).toBe(true);
    expect(isApplied("20261214000000_dashboard_audience.sql", new Set(["20261211000000_grants_hardening.sql"]), renames)).toBe(false);
  });
  it("the self-host bundle carries the renames file, and its runner reads it", () => {
    const cli = readFileSync("deploy/selfhost/bibleever", "utf8");
    expect(cli).toMatch(/tar -czf[^\n]*supabase\/migration-renames\.txt/);
    expect(cli).toMatch(/supabase\/migration-renames\.txt"/);
  });
  it("an upgrade applies the NEW release's migrations before switching to it", () => {
    // found by CI: migrating with releases/current (still the old release) applied nothing new
    const cli = readFileSync("deploy/selfhost/bibleever", "utf8");
    const upgrade = cli.slice(cli.indexOf("cmd_upgrade() {"), cli.indexOf("cmd_rollback() {"));
    expect(upgrade).toMatch(/cmd_migrate --release "\$RELEASE_ID"/);
    expect(upgrade.indexOf("cmd_migrate")).toBeLessThan(upgrade.indexOf('switch_to "$RELEASE_ID"'));
  });
});

describe("readMigrations rules", () => {
  it("refuses two files with one version", () => {
    const r = readMigrations(fixture(["20260101000000_a.sql", "20260101000000_b.sql"]));
    expect(r.problems.join()).toMatch(/share a version/);
  });
  it("refuses a stale copy of a renamed file", () => {
    const r = readMigrations(fixture(["20260101000000_a.sql", "20260102000000_a.sql"], "20260102000000_a.sql 20260101000000_a.sql\n"));
    expect(r.problems.join()).toMatch(/delete the old copy/);
  });
  it("refuses a rename that points at a missing file", () => {
    const r = readMigrations(fixture(["20260101000000_a.sql"], "# note\n20260109000000_x.sql 20260101000000_x.sql\n"));
    expect(r.problems.join()).toMatch(/isn't in supabase\/migrations/);
  });
  it("rejects a malformed renames line", () => {
    expect(() => readMigrations(fixture(["20260101000000_a.sql"], "only-one-name.sql\n"))).toThrow(/expected/);
  });
});
