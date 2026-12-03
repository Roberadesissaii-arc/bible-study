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
2. **Supabase Auth settings** (see docs/release/RELEASE_STATUS.md): email confirmation, anonymous sign-in rate limit and leaked-password protection. **CAPTCHA stays off** until the app passes CAPTCHA tokens (staging test 11). Email sending, templates and addresses: §6.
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
3. **Apply the pending migrations:** `node scripts/db-migrate.mjs --expect <production-ref> --dry` lists them, in name order; then run it without `--dry` (owner, from their computer). The env file needs `SUPABASE_DB_CA` (see `docs/ops/STAGING_SETUP_CHECKLIST.md`).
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
node scripts/email-e2e.mjs <app> <api> <mailpit> <publishable> <secret>   # stack set up as in §6
node scripts/pwa-upgrade-test.mjs <app> <command that points the server's dist/ at a second build>
```

## 6. Email: sign-up confirmation and password reset

Supabase's built-in sender only delivers to the project's own team, a few an hour, so real visitors get no confirmation or reset email without a custom SMTP sender. The plan is **Resend** with the domain `bibleever.com`. Staging is set up and tested first; production only with the owner's go-ahead.

**What the app sends.** Only two emails: "Confirm signup" and "Reset password". There's no magic-link sign-in and no email change.

**The links.** Both templates (`supabase/templates/`) link to `{{ .SiteURL }}/?token_hash=…&type=email|recovery`. The app verifies the token itself (`verifyOtp` in `src/lib/account.ts`), so:
- the link works in whichever browser or mail app opens it;
- asking for a second email doesn't break the first link;
- a used, expired or made-up link opens Sign in with "That link has expired or was already used", and Supabase's own error redirects (`?error_code=otp_expired`) do the same.

Supabase's default `{{ .ConfirmationURL }}` links still work, but only in the browser that asked; elsewhere the app says "please sign in".

### 6.1 Resend (owner)

1. Create a Resend account (the free plan: 3,000 emails a month, 100 a day). Pro is $20 a month for 50,000 and has no daily cap; don't subscribe without the owner's decision.
2. Domains → Add `bibleever.com` (a region near the users; the records name it). Add its records in **Cloudflare → DNS**, each **DNS only** (grey cloud), or use Resend's Cloudflare button (Domain Connect):
   - `MX send` → `feedback-smtp.<region>.amazonses.com`, priority 10;
   - `TXT send` → `v=spf1 include:amazonses.com ~all`;
   - `TXT resend._domainkey` → the DKIM key Resend shows.

   These live on the `send` subdomain and `resend._domainkey`, so they don't touch the apex A records, the `www` record, or any future mail for `@bibleever.com`. Check the zone first and add nothing that already exists.
3. **DMARC** (recommended): `TXT _dmarc` → `v=DMARC1; p=none;`. Add `rua=mailto:<address>` only once a real mailbox exists for the reports. Tighten to `p=quarantine` after a few weeks of clean sending.
4. Wait for **Verified** (usually minutes, up to 72 hours).
5. API keys → create **two**, each "Sending access" and limited to `bibleever.com`: `bible-ever-staging` and `bible-ever-production`. Each key is shown once; paste it straight into the Supabase field below, never into chat, git or a file.

### 6.2 Supabase, per project (staging first)

| Setting | Staging | Production |
|---|---|---|
| Authentication → Emails → SMTP: host, port | `smtp.resend.com`, `465` | same |
| Username / password | `resend` / the staging key | `resend` / the production key |
| Sender email / name | `no-reply@bibleever.com` / `Bible Ever (staging)` | `no-reply@bibleever.com` / `Bible Ever` |
| Templates: Confirm signup, Reset password | the two files in `supabase/templates/` (subjects in each file's first line) | same |
| URL Configuration → Site URL | `https://bible-study-staging.onrender.com` | `https://bibleever.com` |
| Redirect URLs | `https://bible-study-staging.onrender.com/` (and `http://localhost:5173/` if wanted) | `https://bibleever.com/` only (`www` redirects to the apex) |
| Sign In / Providers → Email: Confirm email | on | on |
| Rate limits → emails sent per hour | 30 | 30 to start. Resend's free plan stops at 100 a day, so watch the count and move to Pro before sign-ups near it |
| CAPTCHA | off | off (until the app passes CAPTCHA tokens) |

- The Site URL is what `{{ .SiteURL }}` puts in each link, so it decides which site the email opens. Staging's and production's never point at each other. Staging may also allow `http://localhost:5173/` for local testing; production never does.
- Render's `SITE_URL` must match: `https://bibleever.com` for production.
- A reply-to address isn't set. `no-reply@` receives nothing. Add a support address to the templates only once a real mailbox exists (for example Cloudflare Email Routing forwarding `support@bibleever.com` to an inbox the owner reads).

### 6.3 Checks after setting up a project

On a **local** stack first: `node scripts/email-e2e.mjs …` (38 checks; the header lists the stack settings it needs). Then on the project itself, with a real inbox the owner chooses:
1. Create an account. One email arrives (not in spam), from `Bible Ever <no-reply@bibleever.com>`, and its link opens that project's own site signed in.
2. Open the same link again: "That link has expired or was already used".
3. "Send it again" is disabled for a minute, then sends a new email.
4. Signing in before confirming offers "Send the confirmation email again".
5. Forgot password: the email's link opens "Choose a new password", including on a phone's mail app. The new password works and the old one doesn't.
6. A guest (not signed in) can still read, save and use everything as before.
7. The message headers show `spf=pass`, `dkim=pass` and `dmarc=pass`.
8. Resend → Emails lists each send as Delivered.
