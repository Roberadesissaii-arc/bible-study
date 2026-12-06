# Bible Study: release status

**The one current release-readiness summary.** Update it in place; don't start a new one.

**Verdict (5 Dec 2026, 20:30 UTC): PUBLIC. Production runs `549ce73` at https://bibleever.com (open to everyone since 5 Dec; deployed by hand, Auto-Deploy is Off).**
- **5 Dec 2026, post-launch remediation:** Phase 1 (`8c80ccb`: dev server kept off production, alerts, uptime check, API-role grants) and Phase 2 (`549ce73`: teachings follow the server's clock, views only for opened teachings after playing, retried announcements, sync that merges progress, retries failed writes and keeps deletions) are live. Migrations `20261211` (grants), `20261212` (teaching view availability) and `20261213` (deletion records) are applied, each after a fresh verified backup. After the deploy, checked on production: sync between two devices 20/20, account and sign-in smoke 14/14, Reader and Scripture Audio 4/4, a teaching, a Cinema episode and the podcast play 8/8, Study Plans 3/3, database role checks 8/8, no error lines in the server logs. Recovery that keeps data saved after a release: `docs/ops/DEPLOY_RUNBOOK.md` §3.
- **Open from it:** the Supabase storage quota (below). Two earlier items are settled on branch `selfhost/portable` (not merged yet):
  - **the Uptime schedule:** GitHub ran the 10-minute schedule once in about 11 hours (scheduled workflows are best-effort there). It now runs off the hour and reads its address from the `UPTIME_URL` variable, but it is a second opinion only; the primary monitor is `deploy/selfhost/bibleever monitor` from cron on another machine, or an outside pinger (`deploy/selfhost/README.md` → Monitoring).
  - **the second `20261211` migration (`dashboard_audience`):** it is `20261214000000_dashboard_audience.sql` in the repository, and `supabase/migration-renames.txt` maps it to the name production recorded, so every runner counts it as applied there. History isn't rewritten.
- **Phase 3, self-hosting (5 Dec 2026, branch `selfhost/portable`, not deployed):** a portable Docker install for amd64 and arm64 servers, tested in CI on both, and a rehearsed plan to move production onto it: `deploy/selfhost/README.md` and `docs/ops/SELF_HOST_MIGRATION.md`. Production still runs on Render and managed Supabase; nothing has moved.

*Earlier verdict (4 Dec 2026, 01:15 UTC): deployed privately, `1596dcf` behind Cloudflare Access.*
- **Done:** the security and reliability hardening, master's latest work and the plan-view privacy change are live in production (Gate 4). Migrations 13–15 were applied after a fresh verified backup. The owner gets through Access and the app works; visitors without a session, forged tokens, Render's own address and Render's IP addresses are all refused.
- **Still open, none blocking the private release:**
  - the owner decisions and settings in Gate 2 (legal drafts, media rights, email for real people, monitoring);
  - staging leftovers (Gate 3): notifications on a real phone;
  - **Supabase storage quota:** the organization is over its Storage Size quota; Supabase says projects will be restricted from **2 Jan 2027** if it stays over. To be resolved separately before then;
  - production Auto-Deploy was turned Off on 4 Dec 2026 (`render.yaml` `autoDeployTrigger: "off"`), so a push to `master` deploys nothing; production changes only with a manual deploy;
  - production email: custom SMTP isn't set up, so Supabase's built-in sender reaches only the project's team (enough while the site is owner-only);
  - one performance target isn't met.
**Check before the next release (5 Dec 2026), on `master` after merging `integration/staging` and `selfhost/arcellite`:** tsc and eslint clean; 900/900 unit tests; both builds; server smoke 48/48; process safety 16/16; e2e 52/52; `npm audit --omit=dev` 0 vulnerabilities (one low, dev-only: `minimatch`). Production database (read-only dry run, `db-migrate.mjs --expect <ref> --dry`): all 16 migrations applied, none pending (`20261209000000_teaching_views` was applied on 5 Dec). Render: the owner resumed production on 5 Dec 2026 and deploys by hand. New on this release: teachings that open on a schedule, with a notification from the production server when one opens (it needs `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and `VITE_VAPID_PUBLIC_KEY` on the host; not tried with a real phone).

- **Not claimed:** "100 % secure" or "production ready".
- **The detailed security audit is private.** The per-finding notes and the remediation and hardening reports are kept by the owner outside this public repository.

## Gate 1: code (local) — PASSED (2 Dec 2026)
Run on the integration commit, on a fresh local Supabase stack. Nothing was run against production.

| Check | Result |
|---|---|
| `npx tsc -b` / `npx eslint .` | clean / 0 warnings |
| `npx vitest run` | 808/808 |
| `npm run build`, `npm run build:server` | pass |
| server smoke / process safety | 37/37 / 16/16 |
| `npm audit` (all; production only) | 0 / 0 vulnerabilities |
| fresh local Supabase | 14 migrations applied, no duplicate versions |
| database security suite (`scripts/hardening-test.mjs`) | 72/72 |
| plan views / plan-view upgrade path | 29/29 / 4/4 before and 8/8 after; rollback and re-apply OK |
| Study together (database) | 45/45 (rerun after the known Realtime warm-up miss) |
| Huddle / push (database) | 75/75 / 18/18 |
| Study together / member removal (browsers) | 30/30 / 19/19 |
| sign-in sync (browsers) | 148 writes, 0 mismatched, 0 refused |
| Huddle / push / Study Guide policy (browsers; mock AI) | 52/52 / 14/14 / 18/18 |
| `npm run e2e` | 51/51 |
| Proverbs and plan views (browser) | 23/23 |
| viewports 1440/1024/768/390/360 (16 pages) | 81/81 |
| installed-app upgrade (newer build; original version) | 5/5; 4/4 after a reload |

**How to rerun:**
- **No setup needed:** `npx tsc -b`, `npx eslint .`, `npx vitest run`, `npm run build`, `npm run build:server`, `npm run test:server`, `npm run test:process`, `npm run e2e`.
- **On a local stack** (`CLAUDE.md` §6, "Running the local stack again"): `node scripts/hardening-test.mjs | plan-views-test.mjs | together-test.mjs | huddle-test.mjs | push-test.mjs | account-deletion-test.mjs <api> <publishable> <secret>` (the last needs both builds).
- **Browser suites:** build the app with `VITE_SUPABASE_URL` set to the local stack, serve it with `dist-server`, and run `scripts/mock-providers.mjs 4399` for the Study Guide suites.
- **Not run on this code:** the before/after performance comparison (`docs/release/PERFORMANCE.md` measures the hardening alone).

## Gate 2: owner decisions and settings — OPEN
| # | Decision or action | Where |
|---|---|---|
| 1 | ~~**Push** `integration/staging` to the public repository for staging.~~ Done 2 Dec 2026 (`2575fff`). CI didn't run for it, because the workflow only listed `master`; see Gate 3. | — |
| 2 | **Painted pictures:** viewable by link (now), by signed-in people, or by the owner and study members only; who handles reports and takedowns; whether pictures carry an "AI-generated" label. | — |
| 3 | **Privacy policy and terms:** every `[OWNER TO CONFIRM]`, who runs the app, a contact address, and how long backups keep deleted accounts. Then remove the "Draft" notices on `/privacy` and `/terms`. | `docs/legal/` |
| 4 | **Backups:** answer the dashboard questions, take one export, run one restore test; make an off-site copy of the Storage `media` bucket, `assets/` and `.data/`. | `docs/ops/BACKUPS_AND_RECOVERY.md` |
| 5 | **Media rights, row by row.** What can't be confirmed is held back (`src/content/media-holds.ts`). To release it: confirm Fish's free-model terms and the community voice "Bible Story Teller", or re-record on paid credit; remake the 2 free-plan ElevenLabs sounds (about 100 credits) and remix the 6 Cinema episodes. | `docs/legal/MEDIA_RIGHTS_REVIEW.md` |
| 6 | **Old test data** from earlier agent checks: whether to remove it (the owner has the read-only queries). | — |
| 7 | **Monitoring:** an external uptime monitor; Render log alerts on `"level":"error"`, `"fatal":true`, `budget_80_percent`, `budget_exhausted` and `budget_unavailable`. | `docs/ops/DEPLOY_RUNBOOK.md` |
| 8 | **Plan views:** keep the guest cap of 200 counts per plan per day, or choose another. | `supabase/migrations/20261207000000_plan_views_private.sql` |
| 9 | **Phones:** move the Notifications group above Settings, or leave it reachable by scrolling. | — |
| 10 | **Optional:** the live-model Study Guide test, with a small DeepSeek token cap. | — |
| 11 | **Optional:** repaint the covers that still have painted-in titles (paid xAI calls). | — |
| 12 | **Email for sign-up and password reset.** Supabase's built-in sender only delivers to the project's own team, at a few emails an hour, so real people need custom SMTP. Choose a provider and a sending domain you control, add its DNS records (SPF, DKIM, DMARC), and enter the SMTP settings in Supabase (Authentication → Emails). Then raise the email rate limit, set the Site URL to the production address, and allow `https://<production address>/` as a redirect: sign-up and reset links return to the site's root. Send one sign-up and one reset to a real inbox. CAPTCHA stays off (see below). **Prepared (3 Dec 2026):** Resend with `no-reply@bibleever.com`, the app's link handling and both templates; the steps are in `docs/ops/DEPLOY_RUNBOOK.md` §6, and Gate 3 has the results. **Staging done (3 Dec 2026):** domain verified, staging SMTP and templates set, 21/21 through Resend. Still open: a real-inbox check, and production's own key and settings at cutover. | Supabase dashboard, Resend, Cloudflare DNS |

**Supabase settings to confirm before launch** (dashboard only; the list is in the owner's private records). CAPTCHA stays **off** until the app sends a CAPTCHA token for every protected sign-in flow and staging test 11 passes (`docs/ops/STAGING_TEST_PLAN.md`).

## Gate 3: staging — HOSTED TESTS PASSED (3 Dec 2026); two owner checks left
- **Found:** a push to `integration/staging` started no GitHub Actions run (the workflow's push filter listed only `master`). Fixed in `455efe1`.
- **First CI run (`455efe1`, run 46987900334): FAILED.** `tests/cinema.test.ts` couldn't load, because `scripts/cinema/audio.ts` asked FFmpeg for its version at import and the GitHub runner has no FFmpeg (the other 24 files, 470 tests, passed; e2e was skipped). The tests use no FFmpeg; the version is now read on first use, with a clear message when FFmpeg is missing or isn't FFmpeg. `tests/cinema-audio.test.ts` checks both (it fails on the old code). Locally: 812/812, and the Cinema files pass with FFmpeg hidden.
- **Second CI run (`99147f8`, run 46993110721):** checks passed; **e2e 50/51.** The e2e journey opens Hebrews 11, whose Scripture Audio metadata a local, git-ignored copy had always served; CI has no storage, so it answered 404 and the browser logged it. The Reader behaved as designed (chapter card). The console check now excuses only Chrome's exact 404 message for a GET `/api/drama/<ID>.json` that really answered 404, and a new check forces that 404 and confirms the chapter card shows. Controls that still fail the run: a missing `.mp3`, another API's 404, a malformed drama id, a 500 on the metadata, a `console.error`, an uncaught exception.
- **Third CI run (`f112687`, run 46997817308): PASSED, both jobs.** checks: tsc, eslint, vitest 26 files / 812 tests, both builds, server smoke 37/37, process safety 16/16, `npm audit` 0 vulnerabilities. e2e: 52/52 (7 expected metadata 404s for Hebrews 11, the fallback check passed). No secret values in the log; production and `master` untouched.
- **Staging Supabase project created (owner, 2 Dec 2026):** a separate Free-plan project, checked through the Supabase API to be a different project from production. Its reference and connection string stay on the owner's computer (`.env.staging.local`, git-ignored) and in the owner's private records.
- **Migration tool: TLS verification fixed (3 Dec 2026).** The first staging dry run showed that `scripts/db-migrate.mjs` encrypted its connection but didn't verify the server's certificate, and that `pg` lets ssl settings in a connection string override the `ssl` option.
  - **Now:** `scripts/db-connect.mjs` makes every remote connection verify-full against the Supabase CA named by `SUPABASE_DB_CA` (TLS 1.2+, chain and host name checked, no fallback). It never hands the connection string to `pg`, refuses any parameter in it except `sslmode=verify-full`, stops on a certificate failure, and checks the connection is encrypted and verified before any query. A dry run confirms its session is read-only first.
  - **Tests:** `tests/db-connect.test.ts`, 14 tests with a fake TLS server and no real database; its two script-level tests fail on the old script. Locally: tsc and ESLint clean, vitest 826/826, server smoke 37/37, process safety 16/16.
  - **Against staging:** the correct CA and host connect (TLS 1.3, verified, the chain ending in "Supabase Root 2021 CA"). Refused: an untrusted CA, the right server reached by its IP address (host-name mismatch), a missing CA and a wrong `--expect`. A write in the dry-run session is refused (25006). No password or connection string is printed.
- **Staging migrations APPLIED (3 Dec 2026, owner approved).** `node scripts/db-migrate.mjs --env .env.staging.local --expect <staging-ref>` applied all 14 in order, each in its own transaction: exit 0, no errors. Checked afterwards (read-only, or signed out through the API):
  - **schema** against the migration files: 25 tables, 1 view, 49 functions, 11 triggers, 13 indexes and 45 policies; exactly the 14 files recorded, no shared version;
  - **RLS** on all 25 public tables; every SECURITY DEFINER function pins `search_path`; the server-only tables have no policies, as intended;
  - **Storage:** one private bucket, `media`, reachable only with the server's key;
  - **Realtime:** the Study together policies, and the 12 tables published;
  - **plan views:** the 35 built-in plans published and no personal (`my-`) id; counts readable only for published plans; recording a view needs a signed-in caller;
  - **signed out, through the API** (publishable key, no account), 37/37: no private rows, writes refused, admin functions refused, `media` unreadable;
  - **Auth** (public settings): email and guest sign-in on, email confirmation off, no OAuth; CAPTCHA to be confirmed in the dashboard;
  - **afterwards:** the dry run shows 0 pending. Supabase's security advisor raised no errors; its warnings were reviewed and are recorded privately.
- **Fourth CI run (`12a973c`, run 47033678820): PASSED, both jobs.** checks: vitest 27 files / 826 tests, server smoke 37/37, process safety 16/16. e2e: 52/52. Production, its database and `master` untouched (still `050d91a`).
- **Signed-in checks on staging (3 Dec 2026, owner-authorized disposable accounts):**
  - **Setup:** CAPTCHA was confirmed off first: a sign-in without a token was judged on its credentials, not refused for a missing token. Then three accounts and one guest were created through the public API with the publishable key, plus synthetic data only. A script in the owner's working files, not in the repository, ran **87/87** in the second run.
  - **Isolation:** notes, highlights, bookmarks, studies, personal plans, state and profiles are invisible to other accounts and to signed-out visitors, and can't be changed or forged by them; a guest can't make itself a full account.
  - **Plan views:** a view counts once per person; personal, made-up and malformed ids are refused and leave nothing; nobody writes the tables directly or reads who viewed.
  - **Study together:** a guest can't share or join. Outsiders can't read or save; editors can't take ownership, replace the link, remove people or delete the study. The private live channel admits members only; a removed member loses the key and the channel at once.
  - **Account deletion (at the database level):** everything of the person is gone (20 account-linked columns checked), a study they owned goes for everyone, a study they joined stays with its owner, and their old session no longer works.
  - **Run 1** (80 checks) failed one private-channel join, the very first on the new project; it passed in run 2 without a retry, so it was Realtime warming up.
  - **Cleanup, checked separately:** 0 users, sessions and personal rows; the 35 published plans as before.
  - **Defect found (fixed on staging since 3 Dec 2026; see below):** deleting an account was refused, and nothing is deleted, when that account made the last save to a shared study owned by someone else. It reproduced in both runs. Details are in the owner's private records.
  - **Fix prepared locally (3 Dec 2026), applied to staging later the same day (below):** `supabase/migrations/20261208000000_account_deletion_fix.sql`, with the rollback `supabase/rollback/20261208000000_account_deletion_fix.down.sql`. A study's "last saved by" may be cleared when that account is deleted, but never changed to anyone else. A one-time repair clears any reference to an account that no longer exists.
  - **New suite:** `scripts/account-deletion-test.mjs`, 33 checks through the real `/api/account/delete`. At migration 14 it failed 17 of 33 (the deletion answered 500, and a reference to a deleted account was left). After the fix: 33/33. The scenarios: a member who made the last save, someone who had left, a member who never saved, the owner, the deleted person's old session, and attempts to forge attribution or ownership.
  - **Both migration paths, locally:** a fresh database with all 15, and a database at 14 with data, upgraded by `db-migrate.mjs` in 0.2 s. On the upgrade, a before/after snapshot of every table changed only the migration record, the one function and one stale reference. Hardening 72/72, plan views 29/29, Study together 45/45, Huddle 75/75 and push 18/18 passed on both paths. On the fresh stack, Study together first missed its live-update check, while Realtime was warming up, then passed 45/45 twice.
  - **Rollback, tested:** the defect returns (16 of 33 pass again), the hardening suite still passes, and re-applying gives 33/33.
  - **Not covered here:** the deletion route itself (sign-in token, typed confirmation, same-origin check, removal of painted pictures), which runs on the hosted server: test 9.
- **Fifth CI run (`dab9570`, run 47038158317, the account-deletion fix): PASSED, both jobs.** checks: vitest 27 files / 826 tests, server smoke 37/37, process safety 16/16, `npm audit` 0. e2e: 52/52.
- **Account-deletion fix APPLIED to staging (3 Dec 2026, 04:54 UTC, owner approved).** The dry run showed the original 14 applied and exactly one pending, with verify-full TLS. The migration applied in about 1 s, exit 0. Afterwards: 15 recorded, each with its own version; the new dry run shows 0 pending; the fixed trigger is live and enabled; the foreign key is still ON DELETE SET NULL.
- **Signed-in checks again, without workarounds: 99/99.** These are database and Auth API checks; the `/api/account/delete` route itself is hosted test 9 and hasn't run on staging yet.
  - **Deletion:** a member who made the last save to someone else's study is deleted directly. The study keeps its canvas, version and owner; its "last saved by" is cleared; the member is gone from it; the other editor and the owner still read, save (each save recording its saver) and join the live channel; and nothing anywhere refers to the deleted account.
  - **The old session:** can't sign in, read, save, rejoin with a valid invite or join the live channel.
  - **Someone who had left before deleting:** no reference to them remains; no shared study refers to a missing account.
  - **Attribution and ownership:** a member can't clear or set "last saved by", or take ownership (each refused, 42501).
  - **Unchanged and passing:** isolation, plan-view privacy and Study together permissions.
  - **Cleanup, checked separately:** 0 users, sessions, tokens and personal rows; the 35 published plans as before.
- **Sixth CI run (`b4c1278`, run 47039792999): PASSED, both jobs.** This commit adds `render.staging.yaml`.
- **Render staging service created (owner, 3 Dec 2026)** from `render.staging.yaml`: `bible-study-staging`, plan `0.5c-512mb`, oregon, branch `integration/staging`, deploys after checks pass, health check `/api/ready`, staging keys only, a new VAPID pair, no paid provider key. Its first deploy failed (05:32 UTC) and the second went live at 05:35 UTC on `b4c1278`, after CI had passed (05:06 UTC).
- **Hosted tests (3 Dec 2026, on the staging service), with disposable accounts and synthetic data, each removed afterwards: 137/137.** The scripts are in the owner's working files, not in the repository.
  - **API, headers and deletion route (52/52):**
    - `/api/ready` and `/api/health` answer, show booleans only, and show every paid feature off;
    - http redirects to https; CSP (staging project only, no `unsafe-eval`), HSTS, nosniff, frame and referrer headers are on pages and the API;
    - an unknown API path gets 404, a wrong method 405, and an oversized body 413;
    - robots.txt and the sitemap use the staging address; the manifest and service worker aren't cached, and hashed scripts are immutable;
    - the Study Guide, voice, picture and note-assist routes answer 503 `not_configured`.
  - **Test 9, the real `/api/account/delete` route:** it refuses a request with no Origin, from another site, with a bad body, without the typed confirmation, with no sign-in and with a forged token. A member who made the last save to someone else's shared study then deletes their account (200):
    - the study keeps its owner, version and canvas, with "last saved by" cleared;
    - their notes, highlights and bookmarks go; nothing in any of the 20 account-linked columns refers to them;
    - the remaining member still saves, and the old token gets 401;
    - a real token sent from another site is refused (403);
    - guest and owner deletions work too.
  - **App in a browser (17/17):**
    - **Home and pages:** 45 cold loads with no cache took 0.44–1.03 s (about 350 KB);
    - **sign-in and saving:** automatic guest sign-in; the Reader (John 3:16 text, next chapter); a highlight, note and bookmark made in the app reach the staging database;
    - **Plans:** 35 plans listed, and a plan page counts its view;
    - **Huddle:** a game's lobby shows a joining player live;
    - **PWA:** the service worker is active and caches no API or audio;
    - **layouts:** 390, 360 and 768 px across 8 pages, with no sideways scroll, no CSP violation and no page error.
  - **Streaming, test 4 (32/32).** Genesis 1 and Hebrews 11 Scripture Audio, Genesis 1 Bible Cinema (live version 3) and the newest teaching were copied from the owner's published masters into the staging bucket, at the paths the server reads:
    - JSON and manifests are byte-identical to the masters;
    - ranges answer 206 with the full size, a seek to 90 % gets the right bytes, and a range past the end gets 416;
    - whole files are byte-identical;
    - 12 parallel 11.6 MB downloads took 2.9 s, with the server still ready;
    - in the Reader, Scripture Audio, Cinema and the teaching play and seek to the end;
    - System check passes for all three.
  - **Test 6, revocation across the internet (19/19, three browsers):** after the owner removes a member, the others move to the new live channel within 848 ms. The removed browser receives 0 live frames afterwards and loses the study, and no saved data is lost.
  - **Test 5, installed-app upgrade (8/8):** an app on the previous service worker (`v1`, served in place of `/sw.js`) moves to `v2` after two reopenings. The `v1` caches are deleted, no page is blank (including the 404 page), no API or audio is cached, and it works offline. This is simulated in Edge; not tried on a real phone.
  - **Test 8, notifications in a browser (9/9):** turning notifications on stores the device. The hosted server's test send, signed with the staging key, arrives through Edge's real push service and the service worker shows it. A send without a sign-in is refused, and turning notifications off removes the device.
  - **Seen once, not reproduced:** within 15 minutes of the deploy, 3 page loads waited about 12 s for two small scripts. In about 60 cold loads since, with pauses of up to 70 s, none did.
  - **Copying the media:** single uploads over about 6 MB to the staging bucket were cut off, so the copy used Supabase's resumable upload. The app itself only uploads small pictures.
- **Media held back until their rights are confirmed (`eeb9448`, 3 Dec 2026, owner approved).** `src/content/media-holds.ts` lists them, and `docs/legal/MEDIA_RIGHTS_REVIEW.md` says why:
  - 101 Scripture Audio chapters and 4 teachings made with Fish's free model;
  - 6 published Bible Cinema episodes (1 Samuel 3, 5, 29, 2 Samuel 5, Genesis 14, Esther 5) that play two sounds made on a free ElevenLabs account;
  - every Big Picture trailer, while the feature is off.

  Held items leave the listen data and the Teachings list, and the server refuses their files. Nothing was deleted: the files stay in Storage and the local masters.
  - **Seventh CI run (`eeb9448`, run 47144999229): PASSED, both jobs.** vitest 28 files / 831 tests, server smoke 37/37, `npm audit` 0, e2e 52/52. Render deployed it to staging after the checks passed.
  - **Hosted test on staging (56/56).** One held item of each kind was copied into the staging bucket first, so a refusal is the hold and not a missing file; the copies were removed afterwards.
    - **Routes:** the held Scripture Audio, teaching, Cinema episode and trailer answer 404, plain and with `?v=`, Range and HEAD. Their manifests answer "not available". Case changes, encodings, extra slashes, `..` and the preview path give no audio.
    - **Released items** still stream (206).
    - **Listen data:** no held chapter or trailer is listed. Genesis 14 keeps its Scripture Audio, and 1 Samuel 1 keeps its Cinema episode.
    - **Storage:** on staging and production alike, the public and the unauthenticated Storage addresses are refused (400), because the bucket is private.
    - **Reader, in headless Edge:** 1 Samuel 1 shows its text and the device-voice card, with no request for the held file. Genesis 14's Cinema tab shows "Not produced yet", with no request. Daniel has two listen modes, and Daniel 3 still asks for its recording. Genesis 1 Scripture Audio and Cinema play, and a released teaching plays.
    - **Teachings:** the 7 released teachings are listed, and the 4 held ones aren't.
    - **Phones:** at 390 px, no page scrolls sideways.
    - **Errors:** the browser logged only 404s for the metadata of two *released* chapters that aren't copied to staging's bucket (the Reader shows the chapter card then, by design). There were no other errors.
  - **Caches and links:** signed Storage links are made and used only inside the server, never sent to a browser. Cloudflare doesn't cache the audio (`cf-cache-status: DYNAMIC`). The service worker never caches audio. What remains is the browser's own cache (`max-age=86400`): someone who played a held recording in the last day may replay their own copy for up to a day after the release. The holds take effect on production with the release deploy.
- **Render logs, events and metrics (the owner's exports, reviewed 3 Dec 2026): PARTLY VERIFIED.**
  - **Seen:** the `b402f5d` deploy succeeded. The first attempt timed out on its health check and the next one went live, which explains the first failed deploy above. The server started normally, and the account-deletion events were logged as expected. CPU and memory stayed well under the instance's limits. The captured window shows 4,849 requests and 305 MB outbound.
  - **One warning, expected on staging:** no Redis (Upstash) is configured there, so the per-minute burst limits are kept per server process.
  - **Not verified:** the exports give no exact peak memory figure, and no complete, searchable error log for the later streaming-test window. So "no `fatal`, `route_failed` or `listen_failed` during the tests" is **not** claimed.
- **Not done yet:**
  - **the owner:** a searchable Render log for a test window (or the log stream during the next test run), and the peak memory figure, if these are wanted before launch;
  - **the owner:** notifications and Add to Home Screen on a real iPhone and Android phone (test 8);
  - test 3 (the per-address limit behind the proxy): it applies only once a Study Guide key is set, and staging has none, so it can't run there as configured;
  - test 7: its required part passes (no key → `not_configured`, no call); the optional live-model part waits for the owner's approval;
  - test 11 (CAPTCHA, not before the app sends tokens).
- **Email for sign-up and password reset (3 Dec 2026): PASSED LOCALLY, 38/38; staging waits on the owner's Resend account and DNS.**
  - **Found on a local stack** (Mailpit catching every email), with the default Supabase links:
    - a link worked only in the browser that asked for it, so opening it from a phone's mail app failed silently;
    - asking for a second reset broke the first link, even when the second request was refused;
    - a used, expired or invalid link opened the site with no explanation;
    - there was no way to have the email sent again.
  - **Fixed:**
    - the emails now carry a one-time token that the app verifies itself (`supabase/templates/`, `readEmailLink` in `src/lib/account.ts`);
    - a bad link opens Sign in with "That link has expired or was already used";
    - "Send it again" waits out Supabase's one-email-a-minute rule with a countdown;
    - signing in before confirming offers "Send the confirmation email again".
  - **`scripts/email-e2e.mjs`, 38 checks:**
    - a guest gets a session;
    - one confirmation email per sign-up, and sign-in is refused until it's confirmed;
    - the link signs in, both in the same browser and in another one, and tidies the address bar;
    - reused, made-up and expired links, and Supabase's own `otp_expired` redirect, are explained and sign nobody in;
    - resending is refused within the minute and works after it;
    - a reset works in the same browser after a refused second request, and in another browser; the new password works and the old one doesn't;
    - a reset for an unknown address answers the same and sends nothing;
    - a foreign `redirectTo` is ignored;
    - the screens fit at 390 px;
    - no console errors.
  - **Also:** tsc and ESLint clean, vitest 831/831, both builds, e2e 52/52.
  - **Staging (3 Dec 2026): set up and PASSED 21/21 through the real SMTP path.**
    - **Setup:** `bibleever.com` is verified in Resend, its records checked on Cloudflare's authoritative servers. The staging project uses custom SMTP through Resend with a staging-only key, sending as `Bible Ever <no-reply@bibleever.com>`, with both templates, Confirm email on, CAPTCHA off and the sign-up setting unchanged.
    - **Tests:** with Resend's test addresses, sign-up, resend, the link (once only, an older link refused), reset, both no-enumeration answers, and a bounce all pass. Resend shows the messages Delivered (the bounce Bounced), with the right sender, subjects and links to `https://staging.bibleever.com/`.
    - **Cleanup:** the test accounts were deleted.
    - Steps and details: `docs/ops/DEPLOY_RUNBOOK.md` §6.3.
  - **Real inbox (owner, 3 Dec 2026):** the owner created an account on staging. The confirmation reached their Gmail **Inbox** (not spam), and its link confirmed and signed them in, through the Cloudflare PIN.
  - **Redesigned (owner's request):** both emails now use the app's style and logo (`DEPLOY_RUNBOOK.md` §6), checked at 1440 and 390 px. They are applied in staging. The logo, `/email-logo.png`, is the one file served without signing in, at Cloudflare and at the server; 54/54 unauthorized checks still pass with it.
  - **Not yet tested:** the SPF/DKIM/DMARC results in a real message's headers, and the redesigned email in Gmail and a phone's mail app. Production email isn't set up.
- **Private access (owner decision, 3 Dec 2026: the site stays private, owner first, invitations later): server side DONE and tested; the Cloudflare side waits on the owner.** Design and steps: `docs/ops/DEPLOY_RUNBOOK.md` §7.
  - **How it works:** Cloudflare Access with one-time PINs in front of the address, plus a server check of Access's signed token on every request (`server/access.ts`), so Render's own address, its IPs and direct API or media requests are refused too.
  - **Tested:** `tests/private-access.test.ts` (7) and 10 `private:` checks in `npm run test:server` (47/47):
    - without a token: pages, API, media, data files, the service workers and the manifest answer 403;
    - with a valid token, the site works and media seeks;
    - tokens signed by another key, for another app or issuer, expired, garbage, or only in a cookie are all refused;
    - a half-set configuration refuses everything;
    - refusals are logged without the token.
  - **The manifest** is now requested with credentials, so installing the app works behind Access.
  - **A production-only version** (on `master`'s older server, health check `/api/health`) is on a local branch, `hotfix/private-access`. It was tested the same way (7/7) and isn't pushed or deployed.
  - **Staging (3 Dec 2026): ON, and unauthorized access refused, 54/54.**
    - **Setup:** `staging.bibleever.com` is Proxied with Full (strict). An owner-only Access application uses One-time PIN with 24 h sessions, beside a Bypass application for the certificate challenge path; the server check is on.
    - **At Cloudflare:** every path goes to the sign-in.
    - **At Render's own address:** everything except `/api/ready` answers 403 with no app code, writes and range requests included.
    - **Forged tokens** of five kinds are refused, as a header or as a cookie.
    - **Render's IP connected to directly** serves nothing.
  - **Owner sign-in (3 Dec 2026): works.** The owner signed in with a PIN, the app opened, and an email link confirmed their new account behind Access.
  - **Revocation (3 Dec 2026): works at Cloudflare.** The owner's session was revoked in Zero Trust → Users, and the owner's next visit got the Access sign-in page again. Then the owner opened a password-reset link with no Access session: Cloudflare asked for a PIN first, then the app opened "A new password" signed in. The link survives the detour, because Access carries it in its `redirect_url`. The server can't see a revoke; that limit is in `DEPLOY_RUNBOOK.md` §7.2.
  - **Not yet tested:** the Render subdomain turned off, and real phones. **Known limit:** the server can't see a Cloudflare revoke, so a copied token stays valid at the server until it expires (24 h) for anyone who can reach the server without Cloudflare (`DEPLOY_RUNBOOK.md` §7.2).
- **Test 10, migration rehearsal on a copy of production data: PASSED (3 Dec 2026).** A verified read-only export of production was restored into an isolated local stack, reachable only from this computer (proved before any data was restored). The three new migrations applied and rolled back cleanly against the real data, and the suites passed on it. The export, the report and the details are in the owner's private records, never in this repository. Production wasn't changed.

`docs/ops/STAGING_SETUP_CHECKLIST.md` (setup) and `docs/ops/STAGING_TEST_PLAN.md` (tests 1–10), on a **separate** Supabase project and Render service. They cover what can't be proven locally:
- Render's `checksPass` gate and the health check;
- CSP and HSTS on real https;
- the trusted proxy;
- streaming within 512 MB;
- the service-worker upgrade on a real phone;
- real-time removal across the internet;
- notifications on a real iPhone and Android;
- account deletion;
- plan-view privacy on the hosted API;
- a migration rehearsal on restored production data.

## Gate 4: production — LIVE (privately 3–4 Dec 2026; public since 5 Dec, now `549ce73`)
*The record below is the first, private deploy. Since 5 Dec the site is open to everyone (no Access application in front of it), Auto-Deploy is Off, and the live commit is `549ce73` (see the verdict at the top).*
- **Release commit:** `1596dcf` on `master` (fast-forwarded from `integration/staging`); GitHub CI passed on that commit (checks and e2e). Render shows it **Live** from 01:02 UTC on 4 Dec (8:02 PM local, 3 Dec).
- **Backup:** a fresh export right before migrating; `verify` passed 10/10 (kept on the owner's computer).
- **Migrations:** the dry run listed exactly the three rehearsed files (13–15); applied in order, exit 0. Not run again since.
- **Render:**
  - the environment has the site address, the paid-service budgets and the Access settings (values not recorded here);
  - the health check is `/api/ready`;
  - the deploy was started by hand. The restart of the old commit that held the queue was cancelled first (it was waiting on a health path the old code didn't have);
  - **the `onrender.com` subdomain is turned off:** every path there answers 404;
  - **At the time, Auto-Deploy was "After CI Checks Pass", not Off** (it was set to Off later on 4 Dec; see the earlier verdict above). Syncing the Blueprint set it from `render.yaml`, and the dashboard now offers only "On Commit" and "After CI Checks Pass". A push to `master` that passes CI deploys by itself. To make it Off: set `autoDeployTrigger: off` in `render.yaml` and sync the Blueprint (the owner's call).
- **Cloudflare Access:** an owner-only application for `bibleever.com` and `www.bibleever.com`, with a bypass only for certificate renewal and the email logo. The shared sign-in page keeps its defaults; the other applications in the team are unchanged.
- **Supabase:** the Site URL is `https://bibleever.com`, and `https://bibleever.com/**` is an allowed redirect.
- **Unauthorized-access test (55/55):**
  - **without a session:** every page, API, media, data file, the service worker and the manifest on both host names redirect to the Access sign-in;
  - **at the origin:** before the subdomain was turned off, every path answered 403 except the health check, including POST, PUT, DELETE and range requests, and five kinds of forged token or cookie were refused;
  - **Render's IP addresses:** with each host name, nothing answered 2xx;
  - **after the subdomain was turned off:** the `onrender.com` address answers 404 everywhere.
- **Owner:** signed in through Access with a one-time PIN; the app shows the owner's account.
- **Smoke test, through Access:**
  - `/api/ready` reports ready with the database reachable; `/check` passed 14, with 1 note (notifications not turned on) and 0 failures;
  - Reader: John 3 and Genesis 1. Scripture Audio played Genesis 1 with the verse following, and Bible Cinema played Daniel 3 with a seek;
  - notes (42) and highlights loaded from the account; the Study Studio and the Study together panel opened;
  - a Huddle game was hosted, then ended;
  - CSP is set, responses are compressed, a bad media id and a missing asset answer 404, and `www` redirects to the apex.
- **Held media stay held:** sampled held Scripture Audio, teachings, Cinema episodes and the Daniel trailer answer 404 (Cinema manifests answer `{"available":false}`); released items answer 200/206. Nothing was deleted.
- **Logs:** no `error` or `fatal` lines since the deploy; the only warnings are the test's own refused requests.
- **Rollback, if needed:** Render's Rollback to the previous deploy, and remove `ACCESS_*` only if the owner is locked out. Don't run the `supabase/rollback/` files blindly: they drop tables with their rows (`docs/ops/DEPLOY_RUNBOOK.md` §3).

## Known limits a release would ship with
- **Speed:** LCP is above 2.5 s on every page on a throttled phone. Home is 3.6 s and the Reader 3.8 s, down from 12.5 s and 25.8 s. (`docs/release/PERFORMANCE.md`)
- **First deploy only:** a tab of the old version left open across the deploy shows a blank page when it opens a page it hadn't loaded yet, until the person reloads. Deploy at a quiet hour.
- **Study together:** a removed member can still receive live cursor and drag frames for up to about 0.5 s. Saved content stops at once.
- **Study Guide:** its action policy is proven with mock models only.
- **Moderation:** the keyword screen is a first filter, not full moderation.
- **Size limits:** a row already over a size limit can't be saved again; the rest of its batch is still saved. Run the pre-migration checks.
- **Phones:** the Notifications switch starts under the bottom bar on a 390×844 phone.
- **Untested hardware:** real Chromecast, real iPhone and Android notifications, and Samsung/LG TV browsers.
