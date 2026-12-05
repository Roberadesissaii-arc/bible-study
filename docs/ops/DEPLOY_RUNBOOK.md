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
| A later migration (`20261211` grants, `20261212` teaching view availability, `20261213` deletion records) | Run its file in `supabase/rollback/` (owner). Each is independent of the code: the app keeps working without it (without `20261213`, deletions work as before and a stale device can bring a deleted item back). |
| A setting | Render → Environment → change it back. The service restarts. |
| A budget is spent too fast | Lower `DEEPSEEK_DAILY_TOKENS` (or set 0). It applies at once to new requests; no redeploy is needed. |
| Audio and pictures | Not touched by deploys. A Cinema episode's live version is the `published.json` pointer in Storage; older versions were deleted on 30 Nov 2026, so an older episode can only be rebuilt by remix from the local asset cache. |

### Recovery that keeps new data (the post-launch Phase 2 release)

Never restore a backup over production to undo a release: that throws away everything people saved since the backup. Go forward instead, from the smallest step:

1. **Code only.** Render → Deploys → the previous live deploy → **Rollback**. The older client works with both migrations in place (tested with old and new tabs open together): it ignores `sync_tombstones` and the two new `published_teachings` columns, and a refused view count is ignored. Notes, plans, practice and reading saved meanwhile stay, because they are ordinary rows.
2. **A migration misbehaves.** Run only its file in `supabase/rollback/`. `20261212`'s rollback keeps every view count and only drops the availability columns. `20261213`'s drops the deletion records, never the notes, highlights, bookmarks or studies themselves; the new client then stops writing records (it checks for the missing table) and deletes the way it did before.
3. **Data was damaged.** Take a fresh export first, then restore the pre-release export into an **isolated** database (the owner's private rehearsal script does this) and copy back only the rows that need repairing. Rows created after the release are never overwritten.

Take a fresh export just before applying the migrations, so step 3 has a copy from that moment.

## 4. Watching it

- **Render logs** are JSON lines (`server/log.ts`). Set up Render log alerts, or forward them, for:
  - `"level":"error"`;
  - `"event":"budget_80_percent"` (a provider budget passed 80% of its day or month);
  - `"event":"budget_exhausted"`;
  - `"event":"budget_unavailable"` (the database couldn't be asked, so paid features refused);
  - `"event":"uncaught_exception"`.
- **Alerts from the server** (`server/alerts.ts`, since the post-launch remediation): a fatal error, a spent or unreadable provider budget, and a failed or missed teaching announcement each log `"event":"alert"` with its `kind`, and the production server sends it as a web push to every device of an admin account that turned notifications on (no setup beyond the push keys it already has). Set `ALERT_WEBHOOK_URL` (an https Slack or Discord webhook) on Render to get them there too. One message per kind per 30 minutes.
- **Render health check** `/api/ready` restarts or holds a deploy when Supabase isn't reachable.
- **Uptime check** `.github/workflows/uptime.yml`: every 10 minutes from GitHub, the home page, `/api/ready` and one Scripture Audio manifest (which fails if Supabase restricts the project). It also runs `scripts/schedule-live-check.mjs`, which fails when a scheduled teaching opens within 24 h (or has opened) but the live release doesn't list it, or when the server's clock is more than 2 minutes off: **deploy a release with a new scheduled teaching at least a day before it opens.** A failure is a red run in Actions and an email to the account that last changed the schedule. It runs only from `master`, may start a few minutes late, and GitHub pauses it after 60 days with no repository activity. A dedicated service (UptimeRobot, Better Stack) on `/api/ready` is still the more reliable choice.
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

**Table privileges** (read-only, any environment): `node scripts/grants-check.mjs --env <file> --expect <project-ref>` exits 1 if `anon` or `authenticated` hold TRUNCATE, TRIGGER or REFERENCES on anything in `public`, if `anon` may write anywhere, if `server_records` is open, or if new tables would get those privileges by default. Run it after `20261211000000_grants_hardening.sql` is applied, and after any migration that creates a table.

## 6. Email: sign-up confirmation and password reset

Supabase's built-in sender only delivers to the project's own team, a few an hour, so real visitors get no confirmation or reset email without a custom SMTP sender. The plan is **Resend** with the domain `bibleever.com`. Staging is set up and tested first; production only with the owner's go-ahead.

**What the app sends.** Only two emails: "Confirm signup" and "Reset password". There's no magic-link sign-in and no email change.

**The design.** Both are in the app's style:
- the logo at the top;
- a sans heading with an Instrument Serif italic accent word;
- a pink pill button (confirm) or a charcoal one (reset), full width on phones;
- the tagline at the foot.

They're tables with inline styles, because mail apps ignore most CSS. There's no tracking and no web font is fetched: mail apps without Instrument Serif show Georgia italic. The logo is `{{ .SiteURL }}/email-logo.png`. While the site is private it is the only public file (§7.1 step 3), and a mail app that blocks images shows "Bible Ever" in its place. Checked at 1440 and 390 px.

**The links.** Both templates (`supabase/templates/`) link to `{{ .SiteURL }}/?token_hash=…&type=email|recovery`. The app verifies the token itself (`verifyOtp` in `src/lib/account.ts`), so:
- the link works in whichever browser or mail app opens it;
- asking for a second email doesn't break the first link;
- a used, expired or made-up link opens Sign in with "That link has expired or was already used", and Supabase's own error redirects (`?error_code=otp_expired`) do the same.

Supabase's default `{{ .ConfirmationURL }}` links still work, but only in the browser that asked; elsewhere the app says "please sign in".

### 6.1 Resend (owner)

1. Create a Resend account (the free plan: 3,000 emails a month, 100 a day). Pro is $20 a month for 50,000 and has no daily cap; don't subscribe without the owner's decision.
2. Domains → Add `bibleever.com`. Add exactly the records Resend shows in **Cloudflare → DNS**, each **DNS only** (grey cloud). For this account (3 Dec 2026) they were:
   - `CNAME send` → `send.forge.rmta.net`. This gives the bounce MX and the SPF record through the CNAME, so there is no separate SPF TXT;
   - `CNAME rsend` → `rsend.forge.rmta.net`;
   - `TXT resend._domainkey` → the DKIM key Resend shows.

   Older Resend accounts show `MX send` / `TXT send` (Amazon SES) instead: add whatever the domain page lists, nothing else. These live on `send`, `rsend` and `resend._domainkey`, so they don't touch the apex A records, `www`, or any future mail for `@bibleever.com`. Check the zone first and add nothing that already exists.

   **Done 3 Dec 2026:** Verified in Resend; the records were read back from Cloudflare's authoritative name servers and match Resend's exactly. There's one SPF (through `send`), and no apex SPF or MX.
3. **DMARC** (recommended): `TXT _dmarc` → `v=DMARC1; p=none;`. Add `rua=mailto:<address>` only once a real mailbox exists for the reports. Tighten to `p=quarantine` after a few weeks of clean sending.
4. Wait for **Verified** (usually minutes, up to 72 hours).
5. API keys → create **two**, each "Sending access" and limited to `bibleever.com`: `bible-ever-staging-smtp` (made 3 Dec 2026) and, at cutover, `bible-ever-production-smtp`. Each key is shown once; paste it straight into the Supabase field below, never into chat, git or a file.

### 6.2 Supabase, per project (staging first)

| Setting | Staging | Production |
|---|---|---|
| Authentication → Emails → SMTP: host, port | `smtp.resend.com`, `465` | same |
| Username / password | `resend` / the staging key | `resend` / the production key |
| Sender email / name | `no-reply@bibleever.com` / `Bible Ever` | `no-reply@bibleever.com` / `Bible Ever` |
| Templates: Confirm signup, Reset password | the two files in `supabase/templates/` without the leading comment (subjects in each file's first line) | same |
| URL Configuration → Site URL | `https://staging.bibleever.com` | `https://bibleever.com` |
| Redirect URLs | `https://staging.bibleever.com/**` and `http://localhost:5173/**` | `https://bibleever.com/**` only (`www` redirects to the apex) |
| Sign In / Providers → Email: Confirm email | on | on |
| Rate limits → emails sent per hour | 30 | 30 to start. Resend's free plan stops at 100 a day, so watch the count and move to Pro before sign-ups near it |
| CAPTCHA | off | off (until the app passes CAPTCHA tokens) |

- The Site URL is what `{{ .SiteURL }}` puts in each link, so it decides which site the email opens. Staging's and production's never point at each other. Staging may also allow `http://localhost:5173/` for local testing; production never does.
- Render's `SITE_URL` must match: `https://bibleever.com` for production.
- **Staging, done 3 Dec 2026:** everything in the staging column is set. Supabase only lets you edit the templates once custom SMTP is saved. The SMTP form can fail to save without a message, so reload the page and check that the switch is still on.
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

**Staging, 3 Dec 2026: 21/21 through the real SMTP path, before any real inbox.** The recipients were Resend's test addresses (`delivered+…@resend.dev`, `bounced+…@resend.dev`), which reach no mailbox. Each link's token was read from the staging database, which is the same value the template puts in the link. Checked:
- sign-up sends one email and gives no session, and sign-in before confirming is refused;
- resending is refused within the minute and sends a new link after it; the older link then stops working;
- the latest link confirms and signs in, but only once, and a made-up link is refused;
- a reset email's link signs in once; the new password works and the old one doesn't;
- reset for an unknown address, and sign-up with a taken one, answer as if nothing happened;
- the bounce address is handed to Resend, which records the bounce.

Resend listed the 3 normal messages as Delivered and the bounce as Bounced. Each came from `"Bible Ever" <no-reply@bibleever.com>` with the new subjects, and its link went straight to `https://staging.bibleever.com/?token_hash=…` (no click tracking). The 2 test accounts were deleted afterwards. Items 1, 6 and 7 (a real inbox, the spam folder, the SPF/DKIM/DMARC results, a phone's mail app) still need the inbox the owner chooses.

## 7. Private access: owner and invited people only

The site stays at its address but only people on a list can open it. There are two layers, and both are needed:

1. **Cloudflare Access** (the account's existing Zero Trust team, Free plan) stands in front of the address. A visitor signs in with a one-time PIN sent to their email, and only addresses on the application's policy get through. These PIN emails come from Cloudflare and have nothing to do with the app's own account emails (§6).
2. **The server checks every request** (`server/access.ts`). Cloudflare adds a signed token to each request it lets through. With `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` set, the server refuses anything without a valid token for this application: pages, `/api/*`, media, data files, the service worker and the manifest. That closes the ways around Cloudflare, namely Render's own `onrender.com` address, Render's IP addresses, and direct API or media requests.
   - **The one exception:** `GET /api/ready`, Render's health check, which reports only booleans.
   - **Misconfiguration:** a half-set configuration refuses everything (503) rather than running open.
   - **Tests:** `tests/private-access.test.ts` and `npm run test:server` (the `private:` checks).

What it doesn't change:
- The app's own sign-in, Supabase row-level security, and the media holds all stay as they are. Being let in by Access doesn't release a held recording.
- Supabase's API is a separate address and stays reachable; row-level security protects it, as before.

### 7.1 Setting up one address (staging first: `staging.bibleever.com`)

1. **Render:** service → Settings → Custom Domains → add the address. **Cloudflare DNS:** add the CNAME Render shows, **DNS only** until Render says Verified and Certificate Issued.
2. **Cloudflare → SSL/TLS → Overview:** Full (strict). Check this before any record is proxied.
3. **Zero Trust → Access controls → Applications → Create → Self-hosted:**
   - Name "Bible Ever" (or "Bible Ever staging"), and add the address(es): production takes `bibleever.com` and `www.bibleever.com`.
   - Session duration: 24 hours (staging's setting). That is also the longest a removed person can keep a token the server accepts (§7.2).
   - Login method: One-time PIN only.
   - Policy "Bible Ever owner": Allow, Include → Emails → the owner's address.
   - A second application for the same address with the existing **Everyone Bypass** policy and two destinations:
     - the path `/.well-known/acme-challenge/`, so Render can renew its certificate;
     - the path `email-logo.png`, the logo in the account emails (§6). The server serves that one exact path without a token too, and nothing else.
   - Cookie settings: HttpOnly on, SameSite Lax.
4. Copy the application's **Application Audience (AUD) tag**. On the Render service, set `ACCESS_TEAM_DOMAIN=https://<team>.cloudflareaccess.com` and `ACCESS_AUD=<tag>`. These are not secrets, but they stay out of git like the rest of the environment.
5. **Cloudflare DNS:** switch the record to **Proxied**.
6. **Check:**
   - a private window shows the Cloudflare sign-in; a PIN for an address not on the list is refused; the owner's address gets in and the app works;
   - `https://<service>.onrender.com/` and `curl --resolve <address>:443:<Render IP> https://<address>/` both answer 403 "This site is private", and so do `/api/health`, a media path and `/sw.js` there;
   - `/api/ready` still answers on the Render address;
   - an email link (§6) still signs in after the PIN step.
7. **Render → Custom Domains → Render Subdomain:** turn it off once everything works (a second layer; the server already refuses that address).

**What people see.** The PIN step happens once per device per session (24 h on staging). Within a session, email links open the app directly. With no session, an email link shows the Cloudflare sign-in first and then lands in the app with the link intact. Access carries the link, one-time token included, in its sign-in address, so the token passes through Cloudflare's sign-in page and that browser's history. It still works only once and expires soon. The sign-in page names the Zero Trust team (`<team>.cloudflareaccess.com`), shared with the owner's other Cloudflare applications. Its appearance is set under Zero Trust → Reusable components → Custom pages → Access login page. On the free plan that one page serves every application in the team; per-application pages need a paid plan. Leave it at its defaults (organisation name `<team>.cloudflareaccess.com`, no logo, header, message or background): the owner's other applications share it, and Bible Ever's branding must not appear on their sign-in. Bible Ever is identified by its application name alone ("Log in to Bible Ever staging"; at cutover, the production application's name). Branding the shared page was tried on 3 Dec 2026 and reverted the same day at the owner's request. Don't buy a paid plan for separate pages. Renaming the team changes `ACCESS_TEAM_DOMAIN` and every other application's sign-in address.

### 7.2 Inviting and removing people

- **Invite:** Zero Trust → Access controls → Applications → Bible Ever → Policies → "Bible Ever owner" → Include → Emails → add the address. They open the site, enter their email and type the PIN. They then create their own app account as usual.
- **Remove:** take the address out of the policy, **and** revoke their session (Zero Trust → Team & Resources → Users → the person → Revoke session). Without the revoke, they keep access until their session runs out.
- **Revoke everyone at once:** Access → Applications → Bible Ever → Revoke existing tokens.
- **What revoking can't reach:** Cloudflare enforces a revoke at its edge. The server can only check a token's signature, application and expiry; it can't ask Cloudflare whether the token was revoked. So a token copied out of a browser before the revoke still passes the server's check until it expires (at most the session duration) if someone can reach the server without going through Cloudflare. Turning off the Render subdomain (§7.1 step 7) closes the obvious way round. Keep the session duration short.

### 7.3 Production cutover (owner's go-ahead) and rollback

Production runs `master`. The access check is a small, separate change (`server/access.ts`, its hook in `server/prod.ts`, and the manifest link in `index.html`), so it ships on its own and doesn't wait for the rest of `integration/staging`.

1. **Deploy the change with the two variables unset.** Nothing changes for visitors; check that `/api/ready` answers 200.
2. **Create the Access application** for `bibleever.com` and `www.bibleever.com` (§7.1, step 3), with its Bypass application for the certificate challenge and `email-logo.png`. It has no effect while the records are DNS only. The production version of the change (`hotfix/private-access`) already serves the logo without a token.
3. Set SSL/TLS to Full (strict), then proxy `www`, then the apex. Sign in as the owner on a phone and a computer.
4. Set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` on Render. The service restarts. Run the §7.1 step 6 checks.
5. Turn off the Render subdomain.

**Rollback, from quickest:**
- **The site breaks for the owner:** remove `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` on Render. The server stops checking; Access still guards the address.
- **Cloudflare itself misbehaves:** switch both records back to DNS only. The site is then served straight from Render: open if the variables are unset, refused if they're set.
- **Undo the whole thing:** delete the Access application. Nothing in the database changes at any step.

You can't be locked out: the Render and Cloudflare dashboards are outside Access, so either rollback works from any browser.
