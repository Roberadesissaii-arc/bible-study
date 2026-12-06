# Moving bibleever.com onto self-hosted Bible Ever

**Status (5 Dec 2026): prepared and rehearsed, not started.** Production still runs on Render and managed Supabase.
Nothing in this document has been done to production except read-only exports and media listings. Every step that
changes production (DNS, Render, the Supabase project) is the owner's, at a time the owner picks.

The target is the portable install in `deploy/selfhost/` (README there): the app, PostgreSQL, Auth, Realtime and
Storage on one server you own, reached through a Cloudflare Tunnel or your own HTTPS.

## 1. What moves, and how

| What | How | Checked by |
| --- | --- | --- |
| Accounts and sign-in data (users, identities, sessions, refresh tokens, MFA) | `./bibleever export-supabase` (read-only, one `pg_dump` snapshot) → `./bibleever import-supabase` | row counts per table against the dump itself; GoTrue reads them |
| Every app table (notes, highlights, bookmarks, plans, studies, sync state and deletion records, Huddle, push subscriptions, view counts, budgets, …) | the same export | row counts, every foreign key row by row, row-level security on every public table |
| Migration history | the import applies exactly the source's migrations (renames resolved), then the release's newer ones | names compared with the source's `app_private.migrations` |
| Media (bucket `media`: Scripture Audio, Cinema, teachings, podcasts, voice clips, plan pictures) | `./bibleever media list` (read-only) → `media copy` from the owner's local copies, downloading only what they lack → `media verify --deep` | size and MD5 of every object; each upload read back |
| Web-push keys | copy `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` from Render into `.env` as `VAPID_*` | existing subscriptions keep working only with the same pair |
| Paid-feature keys and budgets (DeepSeek, live voices, pictures) | copy from Render into `.env` (each is off unless its key and budget are set) | `/api/ready` features list |
| Email (sign-up confirmations, password resets) | `SMTP_*` in `.env` | a sign-up on the new site |

**What doesn't move:** Supabase's Auth settings and email templates live in the project, not the database. Compare
them by hand with the self-hosted settings before the move (§4). Render's environment isn't read by anything here.

**Media holds:** the public site runs with every hold (`SITE_MODE=public`, no `MEDIA_PROFILE`; `check` refuses
anything else). Held files are copied like any other, as Storage holds them today, and the app keeps answering 404
for them, exactly as on Render.

## 2. Keeping people signed in

Three things decide whether people notice the move:

1. **Passwords:** the bcrypt hashes move unchanged and GoTrue checks them as Supabase does.
2. **Refresh tokens:** they move with the sessions. A browser's saved refresh token works on the new server.
   Checked in the rehearsal: a migrated guest's token signed in as the same account, and REST then showed it only its
   own rows.
3. **The browser's saved session** (needs a bundle with commit `2bb5d6b` or later):
   - `supabase-js` saves the session under a key made from the Supabase address, so a new address would find nothing,
     sign everyone out, and turn guests into new, empty guests. A managed project (`*.supabase.co`) keeps that key, as
     before; the self-hosted site uses one stable key and, the first time, takes over the session the old address saved.
   - The access token in that session was signed by Supabase's key, which the new server can't check (it has its own
     `JWT_SECRET`). The app sees the other issuer and refreshes the session once with its refresh token.
   - Covered by unit tests (`tests/session-move.test.ts`). **Not yet tried in a real browser across a real move:** do it
     in the dress rehearsal (§5, step 4).

## 3. Rehearsal on real data (5 Dec 2026, local, nothing left the owner's computer)

A read-only export of production, imported into a throwaway local install (Windows, Docker Desktop, amd64):

- **Export:** one snapshot through the session pooler, with the certificate verified; PostgreSQL 17, 21 migrations, a
  216 KB data dump.
- **Import:** every table's rows equal the export (39 tables), every foreign key holds row by row (62), row-level
  security is on for every public table, and the migration history is complete. The renamed `dashboard_audience`
  migration was recognised by its earlier name.
- **Found and fixed in the rehearsal:**
  - production keeps an older row that a later check (added `NOT VALID`) doesn't allow. The import now sets such checks
    aside for the load and puts each back identical and still `NOT VALID`, as on production; the row moves unchanged;
  - the export's count of password formats failed (SQL grouping);
  - the session key and token issuer above.
- **Accounts:** GoTrue listed the migrated accounts; a migrated guest's refresh token signed in as the same account;
  REST returned exactly that account's rows; a new account signed up and signed in; a wrong password was refused.
- **Media:** production lists 1,681 objects (2.9 GB). The owner's local copies (E:) hold all of them, so a full copy
  downloads nothing from Supabase. A sample of 53 objects across every folder, including a multipart upload (142 MB),
  was copied, then verified by size and by hashing every byte: 53/53. Run again, the copy found nothing to do.
- **Limits of this rehearsal:** to spare the computer's nearly full system disk, it used the Supabase images already
  there (PostgreSQL 17.11, Storage v1.84, Realtime v2.147) instead of the pinned ones, and didn't run the app, the router
  or the gateway. The pinned images, the app and the whole lifecycle run in CI on amd64 and arm64 with synthetic data
  (`.github/workflows/selfhost-portable.yml`). The full 2.9 GB copy wasn't run.

## 4. Before the move

- [ ] **Server:** the install in `deploy/selfhost/README.md` done on the real machine, `./bibleever check` clean,
      nightly backups running and their off-site copy pulled at least once, `./bibleever monitor` running from another
      machine.
- [ ] **Bundle:** built from the commit to be released (`--profile public`), the same commit that is (or will be) live
      on Render, so the app doesn't change at the move.
- [ ] **Settings parity** (Supabase dashboard → Authentication, against `.env` and `docker-compose.yml`): anonymous
      sign-ins on; email confirmation; password rules; rate limits; site URL `https://bibleever.com` and its redirect
      URLs; JWT expiry; refresh-token rotation; email templates and sender. Note every difference and decide each.
- [ ] **Email:** `SMTP_*` set; a sign-up and a password reset on the dress-rehearsal hostname arrive.
- [ ] **Keys from Render:** VAPID (same pair), DeepSeek and the other paid keys with their budgets, `ALERT_WEBHOOK_URL`.
- [ ] **Media, ahead of time:** `media list` from production, then `media copy --seed <E: copies> --yes` and
      `media verify --deep` on the real server (it can run days before; it only adds what's missing).
- [ ] **A fresh verified backup of production** (the export in `docs/ops/BACKUPS_AND_RECOVERY.md`), kept off the
      server.

## 5. Dress rehearsal (on the real server, at a test hostname)

1. `PUBLIC_URL=https://<test-host>`, tunnel or DNS for that hostname only, `./bibleever install`.
2. Export production (read-only) and `./bibleever import-supabase <export> --yes`; `media copy` again.
3. `./bibleever health`; browse as a visitor; sign in with the owner's account; open notes, a plan, the Reader with
   Scripture Audio and Cinema, a teaching; host a Huddle; Study together with a second account; a push to the owner's
   phone (System check → test notification).
4. **Session carry-over:** in a browser signed in on bibleever.com, copy the `sb-<ref>-auth-token` entry to the test
   hostname's local storage (or use a copy of the browser profile), open the test site, and check it is the same
   account, without signing in. Do it for a guest too.
5. `./bibleever monitor https://<test-host>` from the monitoring machine; `./bibleever backup`; restore that backup on
   another machine (`./bibleever restore`), and check the counts.
6. Throw the test data away: reinstall with an empty `DATA_ROOT` (or `init` a new one) before the real move. **The
   real move always imports a fresh export.**

## 6. The move (about 30–45 minutes, at a quiet hour)

| Step | Who | What |
| --- | --- | --- |
| 1 | owner | Announce a short maintenance window. |
| 2 | owner | **Stop new writes to Supabase.** Suspend the Render service: no page loads, so new visitors can't reach the app. Browser tabs already open still talk to Supabase directly until they reload, so wait 10 minutes. (Stronger, needs a separate decision: set the Supabase database read-only for the window; reversible, but it is a production change.) |
| 3 | agent/owner | `./bibleever export-supabase` (read-only). Note the export time. |
| 4 | agent/owner | On the new server, with `PUBLIC_URL=https://bibleever.com` and an empty `DATA_ROOT`: `install`, `import-supabase`, `media copy` (only what changed since the earlier copy), `media verify`, `health`. |
| 5 | owner | **Switch:** in Cloudflare, give the tunnel the public hostnames `bibleever.com` (and `www`) with service `http://edge:8080`. That replaces the DNS records that pointed at Render. Note the old records first. |
| 6 | owner/agent | Smoke test as in §5 step 3, on bibleever.com. Watch `./bibleever logs app` and the monitor. |
| 7 | agent | **Late writes:** a second read-only export of Supabase, then `./bibleever compare-exports <first> <second>` (§8). Expected: nothing outside `auth.refresh_tokens`/`auth.sessions`. If rows were written, carry them over (`--rows` lists them) before people use the new site much. |
| 8 | owner | End the window. Keep Render suspended (not deleted) and the Supabase project untouched for at least 14 days. |

**Go / no-go** (decide within the first hour): health and monitor green; owner signed in without signing in again;
notes and plans present; a new sign-up gets its email; media plays; no `error` lines in the app's log.

## 7. Rollback

| When | What to do | What is lost |
| --- | --- | --- |
| Before step 5 | Resume Render. | Nothing. |
| After step 5, before anyone writes | Restore the old DNS records in Cloudflare, resume Render. | Nothing. |
| After people wrote on the new site | Restore DNS and resume Render, **then** carry over what was written on the new site: `./bibleever backup` on the new server and `./bibleever compare-exports <the export used for the move> <that backup> --rows <file>` (§8) list every row added or changed there; copy them into Supabase with the owner's approval (a production write). | Without that copy: everything written on the new site. Sessions refreshed on the new site don't exist on Supabase, so those people have to sign in again, and a guest whose session was refreshed there gets a new guest account. |

Because of the last row, decide go / no-go early. A rollback is cheap only in the first hour.

The new server's own backups (`./bibleever backup`, nightly) and `./bibleever restore` cover failures after the move;
a second server can take over with `restore` from the latest backup (`deploy/selfhost/README.md` → Restoring).

## 8. Rows written between two snapshots

Most tables have no timestamp that every write updates (the sync table `user_state` has none), so writes are found by
comparing snapshots row by row:

```sh
./bibleever compare-exports <earlier export or backup> <later export or backup> [--rows <file>]
```

It compares the tables the earlier snapshot holds and prints, per table, the rows only in the earlier one and only in
the later one (a changed row counts in both). `--rows` writes the rows themselves to a mode-600 file: they hold user
data, so keep that file private and delete it when done. Sign-in refreshes always change `auth.refresh_tokens` and
`auth.sessions`; anything else is a real write.

**Measured in the rehearsal:** an export against itself showed no differences; two production exports about 90
minutes apart showed a new guest, a new profile, 5 new sync rows and 3 events, which is why step 2 stops writes first;
the rehearsal install's backup against its export showed exactly the test account made there and one refreshed guest
session.

## 9. After the move

- Point `UPTIME_URL` (GitHub → Variables) at the site if it changed, and keep the monitor from another machine.
- After 14 good days: decide about Render (delete the service) and the Supabase project (pause, then delete) — both
  the owner's decisions. Supabase restricts the organization from 2 Jan 2027 if it stays over its storage quota, so
  move before then or resolve the quota.
- Update `docs/release/RELEASE_STATUS.md`, `docs/ops/DEPLOY_RUNBOOK.md` and `docs/ops/BACKUPS_AND_RECOVERY.md` for
  the new home.
