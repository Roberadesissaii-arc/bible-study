# Staging setup checklist (separate Supabase project and Render service)

Written on 2 Dec 2026 for the integrated code (master's Proverbs and plan-views work plus `remediation/production-readiness`). **Done steps are ticked [x].** Every step that creates a hosted resource, pushes to GitHub, migrates a hosted database or deploys needs the owner's own go-ahead first. The tests to run once staging exists are in `docs/ops/STAGING_TEST_PLAN.md`.

**Golden rule:** staging never receives a production credential. That covers the database URL and password, the secret key, the VAPID private key, and the AI or voice keys with real budgets. Each staging value is created fresh, and every migration command prints and checks its target before it runs.

---

## A. Before anything (owner)
- [x] The integration commits and merge are done (2 Dec 2026): local branch `integration/staging` (see `docs/release/RELEASE_STATUS.md` (Gate 1)). Staging deploys **one branch**, never a working tree.
- [x] The full local suite passed **on that merge commit** (`docs/release/RELEASE_STATUS.md` (Gate 1)). Rerun it if anything is committed afterwards.
- [x] The branch is pushed to GitHub (2 Dec 2026, owner approved). **The repository is public**, so nothing private goes into it.
- [x] CI runs on pushes to `integration/staging` (`.github/workflows/ci.yml` lists it beside `master`, `455efe1`). Before that change, a push to the branch started no run, so `2575fff` was never checked by GitHub. Both jobs green on `f112687` (run 46997817308).

## B. Supabase staging project (owner, in the Supabase dashboard)
- [x] (2 Dec 2026: created on the Free plan; checked through the Supabase API to be a different project from production.) **New project**, e.g. `bible-study-staging`, in the same organization, region **us-west-2**. Choose a new database password and keep it only in a password manager.
- [x] (3 Dec 2026, read from the public settings: email on, anonymous on, confirmation off, no OAuth.) **Authentication → Providers:** turn on **Anonymous sign-ins** (guests use them). Enable email sign-in as in production.
- [x] (3 Dec 2026: confirmed off through the API: a sign-in without a CAPTCHA token was judged on its credentials, not refused for a missing token.) **Authentication → Attack protection: CAPTCHA stays OFF.** The app sends no CAPTCHA token, so CAPTCHA would block guest entry and sign-up. Staging test 11 (`docs/ops/STAGING_TEST_PLAN.md`) must pass first.
- [ ] **Authentication → URL configuration:** Site URL = the staging address (e.g. `https://bible-study-staging.onrender.com`). Redirect URLs: the staging address plus `http://localhost:5173` for local testing. **Never** the production address.
- [x] (3 Dec 2026) **Email (Resend; `docs/ops/DEPLOY_RUNBOOK.md` §6):** `bibleever.com` is verified in Resend (records in Cloudflare, DNS only, checked on the authoritative servers), with a staging-only sending key `bible-ever-staging-smtp`. In the staging project:
  - SMTP `smtp.resend.com:465`, user `resend`, the staging key, sender `Bible Ever <no-reply@bibleever.com>`;
  - the two templates from `supabase/templates/`;
  - **Confirm email** on, CAPTCHA off, the sign-up setting unchanged.

  The §6.3 checks passed 21/21 with Resend's test addresses.
- [ ] **Email, real inbox:** §6.3 items 1, 6 and 7 (spam folder, SPF/DKIM/DMARC results, a phone's mail app) need an inbox the owner chooses.
- [x] (3 Dec 2026) **Private access (`docs/ops/DEPLOY_RUNBOOK.md` §7.1):** done:
  - `staging.bibleever.com` → the staging service: a CNAME, Render Verified with its certificate issued, then Proxied;
  - SSL/TLS Full (strict);
  - the Access application with an owner-only policy, One-time PIN, 24 h sessions, plus a Bypass application for `/.well-known/acme-challenge/`;
  - `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` on the staging service.

  **Unauthorized checks: 54/54.**
  - At Cloudflare, 18 paths, among them pages, API, media, data, the service workers, the manifest, robots and the sitemap, all go to the Access sign-in.
  - At Render's own address, the same paths, writes and a range request all answer 403 "This site is private" with no app code.
  - Forged tokens (garbage, `alg: none`, HS256, RS256 with a real key id but another key, an unknown key id) are refused as a header and as a cookie.
  - A direct connection to Render's IP with either host name gets no content.
  - `/api/ready` answers.
- [x] (3 Dec 2026) **Private access, owner:** a real PIN sign-in, the app, and an email link behind Access all work. A revoked session gets the sign-in page again.
- [ ] **Private access, still to do:** turn off the Render subdomain (§7.1 step 7). Watch whether Render's certificate renewal works through the proxy (the certificate expires 3 Mar 2027).
- [ ] **Storage:** the bucket `media` (private) is created by the first migration (`20261125000000_init.sql`). Upload a handful of files at their production paths for the streaming tests (one `drama/<id>.mp3` + `.json`, one `cinema/<id>/v1/…` + `published.json`, one `teachings/<id>.mp3`). Copy them from the owner's computer, not from production by script.
- [ ] **Project settings → API:** note the staging URL, the publishable key and the secret key. **Database → Connect:** note the staging session-pooler connection string.
- [x] Record the staging **project ref** (the `<ref>` in `https://<ref>.supabase.co`). It is used by `--expect` below. (Kept in the owner's private records, not here.)

## C. Migrations on staging, with the destination checked
`npm run db:migrate` reads `SUPABASE_DB_URL` from `.env.local` by default, and the owner's `.env.local` points at **production**. For staging, always use a separate env file and `--expect`:

```powershell
# 1. a staging-only env file, in the checkout of the integration branch. The name MUST end in .local: .gitignore covers
#    .env*.local, but NOT .env.staging. Check it before writing anything into it:
git check-ignore -v .env.staging.local
notepad .env.staging.local            # SUPABASE_DB_URL=<staging session-pooler connection string>
                                      # SUPABASE_DB_CA=<path to the Supabase CA certificate>
```
```powershell
# 2. read-only: prints the target project and what it would apply; must say "project <staging-ref>"
node scripts/db-migrate.mjs --env .env.staging.local --expect <staging-ref> --dry
```
```powershell
# 3. apply, only after step 2 showed the staging ref and the expected list
node scripts/db-migrate.mjs --env .env.staging.local --expect <staging-ref>
```
- [x] (3 Dec 2026: "Supabase Root 2021 CA" downloaded and kept outside the repository; the dry run repeated with verify-full.) **CA certificate (since 3 Dec 2026, required):** the script verifies the database with verify-full and won't connect without it. Dashboard → the project → **Database → Settings → SSL Configuration → Download certificate**. Keep it outside every repository (for example in a `.postgresql` folder in your user profile); it is public, not secret, and the same file serves production. The connection string must have nothing after `?` except `sslmode=verify-full`: the script refuses any other parameter, because `pg` would let one override the verified TLS.
- [x] (2 Dec 2026: 14 listed, exit 0; a wrong `--expect` stopped before connecting; the database was empty.) Step 2 lists all 14 migrations as "would apply" on a new staging project, ending with:
  1. `20261205000000_plan_views.sql`
  2. `20261206000000_hardening.sql`
  3. `20261207000000_plan_views_private.sql`
- [ ] **Tested locally on 2 Dec 2026**, on the integrated candidate:
  - the 14 migrations apply in order on a fresh database;
  - upgrading a database that has the earlier migrations works through `db-migrate.mjs`;
  - each new migration's rollback undoes only its own objects, and re-applying gives the same state;
  - old private rows recorded before `20261207…` are hidden but not deleted (`plan-views-upgrade-check.mjs`: 4/4 before, 8/8 after).
  - Report: `docs/release/RELEASE_STATUS.md` (Gate 1).
- [x] **Applied (3 Dec 2026, 03:55 UTC, owner approved):** all 14 in order, exit 0; schema, RLS, storage, Realtime and the 35 published plans checked read-only; the dry run then showed 0 pending. Signed-in checks with disposable accounts on 3 Dec: 87/87, the accounts deleted afterwards, and one account-deletion defect found, which needs a fix. Details: `docs/release/RELEASE_STATUS.md` (Gate 3).
- [x] **Applied (3 Dec 2026, 04:54 UTC, owner approved):** `20261208000000_account_deletion_fix.sql`, the 15th migration. The dry run listed only this one; afterwards 15 were recorded and 0 pending. The signed-in checks then passed 99/99 without workarounds.
- [ ] If `--expect` stops with "points at <another ref>", **stop**. Nothing was changed.
- [ ] The script refuses to run if two migration files share a version.
- [ ] Afterwards, run `docs/ops/PRE_MIGRATION_CHECKS.sql` in the staging SQL editor (read-only). On a new project every count is 0.
- [ ] Delete `.env.staging.local` when done, or keep it only on the owner's computer.

## D. Render staging service (owner, in the Render dashboard)
- [ ] **New → Blueprint** from the repository with **Blueprint path `render.staging.yaml`**, never the default `render.yaml`, which describes the production service (`bible-study`, branch `master`). It creates `bible-study-staging` in **oregon**, with the production plan (`0.5c-512mb`, a paid instance; the free plan sleeps) and only the variables below; every paid provider key is left out.
- [ ] **Branch:** the integration branch (not `master`). **Auto-deploy:** `checksPass` (deploy only after CI is green).
- [ ] **Health check:** `/api/ready`.

### Environment variables for staging
| Variable | Staging value | Never |
|---|---|---|
| `VITE_SUPABASE_URL`, `SUPABASE_URL` | the staging project URL | the production URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | staging publishable key | production's |
| `SUPABASE_SECRET_KEY` | staging secret key | production's |
| `SITE_URL` | the staging address | production's (it goes into robots.txt and sitemap.xml) |
| `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | a **new** pair from `npm run push -- --keys`, written to a separate file, not `.env.local` | production's pair (reusing it would let staging send to real subscribers) |
| `DEEPSEEK_API_KEY`, `DEEPSEEK_DAILY_TOKENS`, `DEEPSEEK_MONTHLY_TOKENS` | **empty** (the Study Guide is off). Only with the owner's separate approval of the live-model plan: a key with `20000`/`60000`. | a real key with no budget |
| `ELEVENLABS_LIVE_API_KEY`, `ELEVENLABS_LIVE_MONTHLY_CHARS` | **empty** (live ElevenLabs off) | the Bible Cinema key (`ELEVENLABS_API_KEY`), which is never set on any hosted server |
| `FISH_API_KEY`, `FISH_VOICE_ID`, `FISH_LIVE_DAILY_CHARS` | empty, or the free model with a small daily budget (e.g. `2000`) | a paid model with no budget |
| `XAI_API_KEY`, `XAI_DAILY_IMAGES` | **empty** (no painting) | — |
| `UPSTASH_REDIS_REST_URL`, `_TOKEN` | empty (limits counted per process) or a separate staging database | production's Redis |
| `TRUST_PROXY_HOPS` | leave unset (defaults to 1 on Render) | — |
| `DEV_ALLOW_LAN_PAID`, `DEV_OWNER`, `DEV_ALLOW_PRODUCTION`, `CINEMA_ALLOW_PAID` | **never set** on a hosted server | — |
| `SUPABASE_DB_URL` | **not on Render at all** (only the migration file on the owner's computer) | — |

- [ ] After saving, `GET https://<staging>/api/health` shows `true`/`false` per service. Expected: Supabase true; DeepSeek, xAI and ElevenLabs-live false while empty.

## E. Mock providers (no paid calls)
- The hosted staging service uses **no** AI provider by default, because every paid budget is empty. The AI-dependent checks (Guide policy, painting confirmation, budget arithmetic) are proven **locally** with `scripts/mock-providers.mjs` (`DEEPSEEK_ENDPOINT` / `XAI_ENDPOINT` pointed at it). They don't need to run on staging.
- If the owner wants the Guide visible on staging without paying, the mock can run as its own small Render service, with `DEEPSEEK_ENDPOINT=https://<mock>/chat/completions` and `XAI_ENDPOINT=https://<mock>/images` on staging. That is an extra paid Render instance, so it's the owner's choice.
- Locally, against the staging database: **don't run** `hardening-test.mjs`, `together-test.mjs` or the other suites against staging. They refuse non-local addresses by design, and they create and delete accounts.

## F. Smoke tests once staging is up (read-only, safe)
```powershell
$s = "https://<staging>"
curl.exe -s -o NUL -w "%{http_code}  /api/ready`n" "$s/api/ready"            # 200
curl.exe -s "$s/api/health"                                                  # true/false only, no values
curl.exe -sI "$s/" | Select-String "strict-transport|content-security|x-content-type|referrer-policy"
curl.exe -s -o NUL -w "%{http_code}  missing asset`n" "$s/assets/nope-123.js"   # 404 (not the app's HTML)
curl.exe -s -o NUL -w "%{http_code}  bad url`n" "$s/%E0%A4%A"                   # 400, and the server keeps running
curl.exe -s -o NUL -w "%{http_code}  robots`n" "$s/robots.txt"                  # 200, names the staging address
curl.exe -s -o NUL -w "%{http_code}  bad range`n" -H "Range: bytes=999999999-" "$s/api/drama/<an uploaded id>.mp3"   # 416
```
**Plan-view privacy on staging.** These are read-only, with the staging **publishable** key; never use the secret key here.
```powershell
$api = "https://<staging-ref>.supabase.co"; $pub = "<staging publishable key>"
# a signed-out visitor sees counts for published plans only: this must print []
curl.exe -s "$api/rest/v1/plan_views?select=plan_id&plan_id=like.my-*" -H "apikey: $pub"
# and can't record a view at all: 401/42501
curl.exe -s -o NUL -w "%{http_code}  record as signed-out`n" -X POST "$api/rest/v1/rpc/record_plan_view" -H "apikey: $pub" -H "Content-Type: application/json" -d '{"p_plan":"ruth"}'
```
- [ ] Open a built-in plan in the staging app as a guest: its card shows 1 view afterwards. Let the Study Guide make a personal plan and open it: **no** request to `record_plan_view` is sent (DevTools → Network), and the counts list never contains a `my-…` id.
- [ ] Open `https://<staging>/plans` (the cards show view counts) and `https://<staging>/check` on a phone and on a computer: every row passed or a note; **Copy report** into the release notes.
- [ ] Render → Logs: there are no `"fatal":true`, `route_failed` or `listen_failed` lines after the deploy. `budget_unavailable` is expected while budgets are empty. *Partly verified (3 Dec 2026, the owner's exports): a normal start, the expected account-deletion events and one expected Redis warning on staging; there was no complete searchable log for the later streaming-test window, so this stays open (`docs/release/RELEASE_STATUS.md`, Gate 3).*
- [x] Media holds (3 Dec 2026, `eeb9448`): the held recordings, teachings, Cinema episodes and trailers answer 404, aren't listed, and released media still play. Hosted test 56/56 (`docs/release/RELEASE_STATUS.md`, Gate 3).

## G. CI verification
- [x] GitHub → Actions → the run for the pushed commit shows both jobs green (every push since `f112687`; latest `eeb9448`): **checks** (tsc, eslint, vitest, both builds, server smoke, process safety, `npm audit --omit=dev --audit-level=high`) and **e2e** (`npm run e2e` in Chrome).
- [ ] Render → Events shows the deploy **started after** the checks passed (`checksPass`). *Seen for `b402f5d` in the owner's exports, and `eeb9448` went live after its CI run; the failing-commit test is still to do.* Push a deliberately failing commit to a throw-away branch to see that Render does **not** deploy it (test plan §1).
- [ ] The CI run used `npm ci`, so the installed versions are the lock file's. `cross-spawn` 7.1.2 is the security fix; the local `node_modules` used in testing still had 7.0.6.

## H. Rollback plan
| What went wrong | Do this |
|---|---|
| The new deploy is broken | Render → the service → **Rollback** to the previous deploy (one click; the database is untouched). |
| A migration failed halfway | `db-migrate.mjs` runs each file in a transaction and stops at the first failure, so nothing from that file is left. Fix the file and run again. |
| A migration applied but must be undone | Back up first. Then run the rollbacks in **reverse** order with `psql` against the **checked** staging URL: `20261208000000_account_deletion_fix.down.sql` (brings the account-deletion defect back), then `20261207000000_plan_views_private.down.sql`, then `20261206000000_hardening.down.sql`, then `20261205000000_plan_views.down.sql`. Then delete those names from `app_private.migrations`. Each was tested locally (`docs/release/RELEASE_STATUS.md` (Gate 1)). |
| The installed app shows an old version | It recovers after one reload; v2 service workers recover on their own. If needed, bump `VERSION` in `public/sw.js` and redeploy. |
| Staging data is wrong | Staging is disposable: delete the project and start again. Never copy staging data into production. |
