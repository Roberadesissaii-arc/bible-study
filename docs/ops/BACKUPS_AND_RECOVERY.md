# Backups and recovery: audit and plan

Status: **not verified in production.** This audit had no access to the Supabase dashboard, so every "unknown" below is for the owner to check.

## What exists and where

| Data | Where it lives | Copies today | Risk |
|---|---|---|---|
| User data (notes, highlights, bookmarks, studies, plans, state, shared studies, Huddle, push devices) | Supabase Postgres | Supabase's backups, which depend on the plan (unknown). Users' devices hold their own copy of their own items (localStorage). | **Unknown.** Check the plan's daily backups and PITR. |
| Published audio (Scripture Audio `drama/`, Bible Cinema `cinema/`, teachings, voice clips) and painted pictures | Supabase Storage bucket `media` | **Storage is not covered by database backups.** The owner's computer holds most source renders (`.data/`), but non-live Cinema versions were deleted on 30 Nov 2026. | **High:** a deleted bucket or file has no copy in the cloud. |
| Original artwork (`assets/`) | the owner's computer only (git-ignored) | none | **High:** single disk. |
| Production tooling state (`.data/cinema/ledger.json`, `approvals.json`, asset cache) | the owner's computer only | none | **High:** single disk; losing the ledger blinds the paid-call guard. |
| Code | GitHub (private) plus local checkouts | git | Low |
| Keys | `.env.local` on the owner's computer, and Render | none in git | Keep a copy in a password manager. |

## Recommended (owner to choose)

1. **Supabase plan:** confirm daily backups. Consider PITR if the app has real users (paid add-on).
2. **Off-site copy of Storage:** a monthly (and after every publishing session) copy of the `media` bucket to another location. One option is the Supabase CLI `supabase storage cp -r ss:///media ./media-backup --experimental`, or any S3-compatible sync, run from the owner's computer with the secret key. It is read-only on production.
3. **`assets/` and `.data/`:** copy them to an external drive or a private cloud folder (they are large: `.data/drama` alone is about 2.9 GB).
4. **A restore drill once:** restore a database backup into a scratch Supabase project, point a local build at it, and run `scripts/hardening-test.mjs` and the e2e. This proves the backup is usable.
5. **Write down recovery-time and data-loss targets**, e.g. "back within a day, lose at most a day."

## Account deletion and backups
Deleting an account (Profile → Delete account) removes it from the live database at once. Backups keep it until they expire; the privacy draft says so ([OWNER TO CONFIRM] the retention period).

## Read-only backup export and restore test (final hardening, 2 Dec 2026)

Nothing below writes to production. It needs the production **database connection string** (Supabase dashboard → Project Settings → Database → Connection string, "Session pooler" or direct) and, for Storage, the secret key from `.env.local`. Never paste either into a chat, a file in the repo, or a command line that is logged; use an environment variable in your own terminal.

### 1. Export (read-only on production)
```powershell
# the connection string goes into an environment variable for this terminal only
$env:PROD_DB_URL = Read-Host "Paste the production connection string"   # typed by the owner, not saved anywhere
$day = Get-Date -Format yyyy-MM-dd
New-Item -ItemType Directory -Force "D:\bible-study-backups\$day" | Out-Null
# schema and data of the app's own schema; pg_dump only reads
pg_dump $env:PROD_DB_URL --schema=public --no-owner --no-privileges --format=custom --file "D:\bible-study-backups\$day\public.dump"
# who has an account (auth.users) is exported separately, because it holds email addresses: keep this file encrypted
pg_dump $env:PROD_DB_URL --schema=auth --table=auth.users --data-only --format=custom --file "D:\bible-study-backups\$day\auth-users.dump"
Remove-Item Env:PROD_DB_URL
```
- `pg_dump` needs the PostgreSQL client tools, version 17 or newer (the server's major version or newer).
- Storage: copy the `media` bucket with the Supabase CLI (`supabase storage cp -r ss:///media D:\bible-study-backups\<day>\media --experimental`, linked to the project) or an S3-compatible sync. Both only read.

### 2. Restore test (local, never production)
1. Start a throw-away local stack (Docker): `npx supabase start` in a scratch folder with the repository's `supabase/migrations` copied in (README → Testing).
2. Restore into it: `pg_restore --dbname "postgresql://postgres:postgres@127.0.0.1:54322/postgres" --data-only --disable-triggers "D:\bible-study-backups\<day>\public.dump"`. Use `--data-only` because the migrations already made the schema; `--disable-triggers` stops the version triggers from changing restored rows.
3. Check it: compare row counts with production (same query on both: `select 'notes', count(*) from public.notes union all select 'studies', count(*) from public.studies …`), then run `node scripts/hardening-test.mjs <local api> <publishable> <secret>` and `docs/ops/PRE_MIGRATION_CHECKS.sql` against the local stack.
4. Point a local production build at it (`VITE_SUPABASE_URL=http://127.0.0.1:54321 …`, as in the Study together test setup) and open a restored account's notes in the browser.
5. Write down how long it took: that is the real recovery time.
6. Delete the local stack and the decrypted dump afterwards (they hold real people's data).

### Questions only the Supabase dashboard can answer (owner)
- Which plan is the project on, and does it include **daily backups**? How many days are kept?
- Is **Point-in-Time Recovery** on? (Paid add-on.)
- Has a backup ever been restored? (Dashboard → Database → Backups shows the list; restoring replaces the live database, so only ever restore into a **new** project.)
- Is the `media` bucket included in any backup? (Normally not: Storage objects are not in database backups.)
- Who else has access to the project (Organization → Members), and is two-factor sign-in on for each?
- The database's Postgres major version (Settings → Infrastructure), so `pg_dump` matches it.
