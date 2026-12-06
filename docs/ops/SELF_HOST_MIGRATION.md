# Moving bibleever.com onto self-hosted Bible Ever

**Status (6 Dec 2026): prepared and rehearsed locally, including the install package's whole lifecycle on Windows with Docker Desktop and synthetic data; the next milestone is the dress rehearsal on the real server (§5).** Production still runs on Render and managed Supabase.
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
     in the dress rehearsal (§5.3, step 9).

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
- [ ] **Install package:** built from the commit to be released (`./bibleever package --profile public`, or CI's
      Self-host bundle → packages artifact), the same commit that is (or will be) live on Render, so the app doesn't
      change at the move. Its `PACKAGE` file names that commit and every pinned image.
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

The next milestone: the whole install and migration on the machine that will run the site, with a fresh copy of
production, at a test hostname. Production, its DNS and Render are not touched. It ends either with the test data
thrown away, or with the install kept and re-initialised for the real move.

### 5.1 What the owner decides or provides first

| Item | Why |
| --- | --- |
| **The machine.** A Raspberry Pi 5 (8 GB, NVMe), or the server that already runs other services. | On a server with other services, the rehearsal runs beside them (5.2) and must leave them alone. |
| **A test hostname** and a **second Cloudflare Tunnel** for it (its own token). | The rehearsal never shares a tunnel or hostname with anything that is live. |
| **Cloudflare Access on the test hostname** (the owner and the test accounts' emails), at Cloudflare's edge. | The rehearsal holds a copy of real people's data at a new address. This is not the app's private mode (`SITE_MODE` stays `public`), and `bibleever.com` gets no Access at the real move. |
| **Approval for one read-only production export** (`export-supabase`) and for copying it to the server. | It is a copy of user data on new hardware. |
| SSH access for the agent with a **key** (agents never type passwords). | Repeated failed logins can trip fail2ban. |
| SMTP details, or `ENABLE_EMAIL_AUTOCONFIRM=true` for the rehearsal only. | Confirmations and resets on the test hostname. |

### 5.2 Side by side with other services

- Its own folder (`/opt/<name>`), its own `COMPOSE_PROJECT_NAME`, its own `DATA_ROOT` on the data disk
  (`./bibleever init --data-root …`). Nothing is shared with an existing install: no folder, volume, network or
  tunnel.
- `INGRESS=tunnel` publishes **no** ports; `./bibleever check` must say so before `install`.
- Headroom first: at least **1.5 GB of free memory** (the stack peaks at about 0.7 GB in CI) and **30 GB free** on
  the data disk with `BACKUP_KEEP=3`. Watch `docker stats` for the other services during the rehearsal.
- **Leave out:** `VAPID_*` (with production's pair and the imported push subscriptions, the new server's teaching
  announcer would notify real people's phones), the paid-feature keys and budgets, and production's
  `ALERT_WEBHOOK_URL`.

### 5.3 Steps, and what each one records

| # | Step | Commands | Record |
| --- | --- | --- | --- |
| 1 | Settings and checks | unpack the install package (`sha256sum -c`, `tar -xzf … --strip-components=1`, `sha256sum -c SHA256SUMS`); `./bibleever init --public-url https://<test-host> --data-root <dir> --ingress tunnel`; edit `.env`; `./bibleever check` | `check` output; the free memory and disk |
| 2 | Install | `./bibleever install` (the package's own release; pulls the pinned images for this architecture) | how long it takes; `health` |
| 3 | Empty-site checks | browse as a visitor; sign up and sign in with a test account | — |
| 4 | **Realtime warm-up** | right after `up`, open Study together in two browsers and time the first live change; again 5 minutes later | seconds to the first live change. On arm64 in CI, the first change missed a 7.5 s wait on every run and arrived on the retry a minute later |
| 5 | Load on this hardware | `docker run --rm --network <project>_default -v "$PWD/test:/t:ro" node:24.22.3-bookworm-slim node /t/load.mjs http://edge:8080 <ANON_KEY> 60 32`, with `docker stats` running | requests/s, p95, peak memory per service (these replace the CI figures in the README) |
| 6 | Production export (approved) | on a trusted machine: `./bibleever export-supabase <env-file> <dir>`; copy it to the server; `./bibleever import-supabase <dir> --yes` | the counts the import prints; its notes |
| 7 | Media | copy the owner's local media copies to the server; `./bibleever media list --source-env <f> --manifest m.json`; `media copy --manifest m.json --seed <copy> --yes`; `media verify --manifest m.json --deep` | time; objects copied, downloaded (expected 0) and verified |
| 8 | Smoke test with real data | sign in as the owner; notes, highlights, a plan, the Reader with Scripture Audio and Cinema, a teaching, a podcast, Huddle, Study together with a second account, System check | anything that differs from bibleever.com |
| 9 | **Session carry-over** | in a browser signed in on bibleever.com, copy the `sb-<ref>-auth-token` entry to the test hostname's local storage, then open the test site; again for a guest | same account, no sign-in (the automated version is `scripts/session-move-test.mts`, 12/12 in CI) |
| 10 | Push, separately | empty `push_subscriptions` **in the rehearsal's copy**, set a **new** VAPID pair, subscribe the owner's phone on the test site, System check → test notification; then remove the keys again | delivered or not |
| 11 | Backup and restore elsewhere | `./bibleever backup`, `verify-backup`, the off-site pull (`pull-backup.sh`/`.ps1`), `restore` on another Linux machine or VM | backup size and time; counts after the restore |
| 12 | Upgrade and rollback here | `./bibleever upgrade <newer package>`, then `./bibleever rollback` and forward again | both pass `health`; time the site was down |
| 13 | Reboot | reboot the server | the stack comes back by itself; an unmounted data disk stops it instead of writing to the system disk |
| 14 | Monitoring | `./bibleever monitor https://<test-host>` from another machine, from cron; stop `edge` once to see the alert | alert received |
| 15 | Late writes | a second read-only export some hours later; `./bibleever compare-exports <first> <second>` | what production wrote meanwhile (expected: a few sync rows and sessions) |
| 16 | Clean up | `./bibleever down`; delete the rehearsal's `DATA_ROOT` and backups (they hold user data), the second tunnel and the test hostname; or keep the install and `init` an empty `DATA_ROOT` for the move | what was removed |

**The real move always imports a fresh export** (§6), never the rehearsal's data.

## 6. The move (about 30–45 minutes, at a quiet hour)

| Step | Who | What |
| --- | --- | --- |
| 1 | owner | Announce a short maintenance window. |
| 2 | owner | **Stop new writes to Supabase.** Suspend the Render service: no page loads, so new visitors can't reach the app. Browser tabs already open still talk to Supabase directly until they reload, so wait 10 minutes. (Stronger, needs a separate decision: set the Supabase database read-only for the window; reversible, but it is a production change.) |
| 3 | agent/owner | `./bibleever export-supabase` (read-only). Note the export time. |
| 4 | agent/owner | On the new server, with `PUBLIC_URL=https://bibleever.com` and an empty `DATA_ROOT`: `install`, `import-supabase`, `media copy` (only what changed since the earlier copy), `media verify`, `health`. |
| 5 | owner | **Switch:** in Cloudflare, give the tunnel the public hostnames `bibleever.com` (and `www`) with service `http://edge:8080`. That replaces the DNS records that pointed at Render. Note the old records first. |
| 6 | owner/agent | Smoke test as in §5.3 step 8, on bibleever.com. Watch `./bibleever logs app` and the monitor. |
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
