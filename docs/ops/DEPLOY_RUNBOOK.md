# Deployment and rollback runbook

This covers the remediation branch `remediation/production-readiness` and every release after it. Nothing here has been done to production yet. Each step that touches production needs the owner's go-ahead.

## 0. What a release consists of

| Part | Where | How it changes |
|---|---|---|
| Web app and server | Render web service `bible-study` (`render.yaml`) | a commit on `master` that passes CI (`autoDeployTrigger: checksPass`) |
| Database | Supabase project | `npm run db:migrate` from the owner's computer (`SUPABASE_DB_URL` in `.env.local`) |
| Settings and keys | Render → Environment | by hand; never in git |
| Audio and pictures | Supabase Storage `media` bucket | by the owner's production tools (`.data/cinema/tools`, `scripts/*`), never by a deploy |

## 1. Before the first public deploy (once)

1. **Set the environment** on Render (README → Deploying → Render, and `.env.example` §"Spending limits" and §"Hosting"):
   - `SITE_URL` (the public https address);
   - `DEEPSEEK_DAILY_TOKENS` and `DEEPSEEK_MONTHLY_TOKENS` (empty means the Study Guide is off);
   - `ELEVENLABS_LIVE_API_KEY` with `ELEVENLABS_LIVE_MONTHLY_CHARS`, which must be a key or workspace that is **not** the Bible Cinema one (empty or 0 means live clips use Fish only);
   - `FISH_LIVE_DAILY_CHARS` and `XAI_DAILY_IMAGES` (empty means pictures are off);
   - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (recommended);
   - the VAPID trio.
2. **Supabase Auth settings** (see docs/release/RELEASE_STATUS.md): email confirmation, anonymous sign-in rate limit and leaked-password protection. **CAPTCHA stays off** until the app passes CAPTCHA tokens (staging test 11).
3. **Backups:** confirm the Supabase plan's backups or PITR, and make one off-site copy of Storage (docs/ops/BACKUPS_AND_RECOVERY.md).
4. **GitHub:** let the CI workflow (`.github/workflows/ci.yml`) run once on the branch and confirm both jobs are green. Render's `checksPass` uses them.

## 2. Release order for this branch (migration + new server)

The migration `20261206000000_hardening.sql` and the new app depend on each other in two places:
- **The new server needs the migration.** It calls `consume_usage` and `budget_reserve`. Without them, paid routes **fail closed** (500 or 503); the site itself keeps working.
- **The old app clashes with the migration.**
  - It still sends `is_guest` with each profile update, which the migration refuses (a 403 on that one background request; "last seen" isn't updated).
  - It joins the live Study together channel as a public channel, so old and new tabs won't see each other's live cursors until the old tab reloads.

Neither clash loses data. So:

1. **Dry run on a local stack:** apply the migration to a fresh local stack and run every suite (§5). Done for this branch; the results are in `docs/release/RELEASE_STATUS.md` (Gate 1).
2. **Back up first:** note the time, and confirm a backup or PITR point exists.
3. **Apply the migrations:** `20261206000000_hardening.sql`, then `20261207000000_plan_views_private.sql` (production already has `20261205000000_plan_views.sql`). Run `node scripts/db-migrate.mjs --expect <production-ref> --dry` first, then without `--dry` (owner, from their computer).
4. **Merge to `master`** (owner's approval), wait for CI, and Render deploys.
5. **Smoke-check production right after the deploy:**
   - `curl -s https://<site>/api/ready` → `{"ready":true,…}`, with `features` showing what you switched on;
   - `curl -sI https://<site>/` shows `content-security-policy`, `strict-transport-security` and `content-encoding: br`;
   - `curl -s -o /dev/null -w "%{http_code}" "https://<site>/%E0%A4%A"` → `400`, and the site still answers afterwards;
   - `curl -s -o /dev/null -w "%{http_code}" https://<site>/assets/missing.js` → `404`;
   - open the site in a browser: Home, the Reader with audio, a Bible Cinema episode (seek in it), System check (`/check`), sign in, Study together with two accounts, and a Huddle game;
   - Render logs: no `"level":"error"` lines.
6. **Proxy check:** from two different networks (for example a phone on mobile data and a computer on Wi-Fi), open the site. Then in Render logs, temporarily add or inspect one request's `x-forwarded-for` to confirm Render puts the visitor's address last (`TRUST_PROXY_HOPS=1`). If Render adds more hops, set `TRUST_PROXY_HOPS` to match.

## 3. Rollback

| What broke | Do this |
|---|---|
| The new code (site or server) | Render → Deploys → pick the previous deploy → **Rollback**. Or revert the merge commit on `master` (CI → auto-deploy). |
| The migration | `psql "$SUPABASE_DB_URL" -f supabase/rollback/20261206000000_hardening.down.sql` (owner). It keeps every row. Roll the code back **too**: the new server needs the migration's functions. |
| A setting | Render → Environment → change it back. The service restarts. |
| A budget is spent too fast | Lower `DEEPSEEK_DAILY_TOKENS` (or set 0). It applies at once to new requests; no redeploy is needed. |
| Audio and pictures | Not touched by deploys. A Cinema episode's live version is the `published.json` pointer in Storage; older versions were deleted on 30 Nov 2026, so an older episode can only be rebuilt by remix from the local asset cache. |

## 4. Watching it

- **Render logs** are JSON lines (`server/log.ts`). Set up Render log alerts, or forward them, for:
  - `"level":"error"`;
  - `"event":"budget_80_percent"` (a provider budget passed 80% of its day or month);
  - `"event":"budget_exhausted"`;
  - `"event":"budget_unavailable"` (the database couldn't be asked, so paid features refused);
  - `"event":"uncaught_exception"`.
- **Render health check** `/api/ready` restarts or holds a deploy when Supabase isn't reachable.
- **External uptime monitor** (owner's choice of service) on `https://<site>/api/ready`.
- **Provider dashboards** (DeepSeek balance, ElevenLabs usage, Fish credit, xAI). The budgets bound spending, but check monthly that the numbers match.

## 5. The test suites (run before any release)

```powershell
npx tsc -b
npx eslint .
npx vitest run --maxWorkers=1
npm run build
npm run build:server
npm run test:server
npm run e2e
```

With a **local** Supabase stack (CLAUDE.md §6), the app built against it and served with `npm start` on `<app>`:

```powershell
node scripts/hardening-test.mjs <api> <publishable> <secret>
node scripts/together-test.mjs <api> <publishable> <secret>
node scripts/push-test.mjs <api> <publishable> <secret>
$env:HUDDLE_AVATAR=1; $env:HUDDLE_SCREENS=1; node scripts/huddle-test.mjs <api> <publishable> <secret>
node scripts/together-e2e.mjs <app> <api> <publishable> <secret>
node scripts/huddle-e2e.mjs <app> <api> <publishable> <secret>
node scripts/push-e2e.mjs <app> <api> <publishable> <secret>
node scripts/pwa-upgrade-test.mjs <app> <command that points the server's dist/ at a second build>
```
