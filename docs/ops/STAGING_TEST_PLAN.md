# Bible Study: staging test plan

**Nothing here has been run.** Staging doesn't exist yet. This plan is what must pass on a hosted staging copy before production. It was written on 2 Dec 2026; staging deploys the branch `integration/staging`. Every step needs the owner, because it creates hosted resources or uses the owner's accounts.

## 0. Setting staging up (owner)

| Piece | What to create | Notes |
|---|---|---|
| Supabase | a **new** project, e.g. `bible-study-staging`, same region as production (us-west-2) | Never point staging at the production project. Apply every file in `supabase/migrations` in order with `npm run db:migrate`. **Careful:** that script reads `SUPABASE_DB_URL` only from `.env.local`, and the owner's normal `.env.local` points at **production**. Use `node scripts/db-migrate.mjs --env .env.staging.local --expect <staging-ref> --dry` first (it prints the target and stops on any other project), then the same without `--dry`. Full steps: `docs/ops/STAGING_SETUP_CHECKLIST.md` §C. Turn on anonymous sign-ins, as in production. |
| Render | a **separate** web service made by hand (New → Web Service, not the Blueprint, which names the production service `bible-study`), named `bible-study-staging`, branch `integration/staging` | Auto-deploy only after CI checks pass. Set `SITE_URL` to the staging address. Leave every paid key **empty** at first: an empty budget means the feature is off (fail-closed). |
| Keys | the staging Supabase URL, publishable key and secret key; **new** VAPID keys (`npm run push -- --keys` into a separate file) | Don't reuse production's VAPID pair or secret key. |
| GitHub | push the branch, so `.github/workflows/ci.yml` runs | `checksPass` deploys only after CI is green. |
| Media | copy a handful of files (one Scripture Audio chapter, one Cinema episode, one teaching) into the staging bucket `media` at the same paths | That is enough for the streaming tests; the whole bucket is not needed. |

Optional, later: paid keys with **tiny** budgets (`DEEPSEEK_DAILY_TOKENS=20000`, `XAI_DAILY_IMAGES=2`, `ELEVENLABS_LIVE_MONTHLY_CHARS=500`) for a live-model check. That needs the owner's separate approval: see §12 of the owner's private security notes.

## Acceptance tests

Each test has a pass rule. Write the result, date and who ran it next to each.

### 1. Deploy gate and readiness
- Push a commit that fails `npx tsc -b`: CI is red and Render **does not** deploy (checksPass). Revert it: CI is green and Render deploys.
- `GET /api/ready` → 200 once the Supabase keys are set; with `SUPABASE_SECRET_KEY` removed, the next deploy's health check fails and Render keeps the old version running.
- `GET /api/health` shows only `true`/`false` per service, never a value.
- **Pass:** all three.

### 2. Security headers on real https
- `curl -sI https://<staging>/` and `…/api/health`: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `frame-ancestors 'none'` in the CSP.
- Open Home, the Reader (play Scripture Audio and Cinema), Studio, Huddle and Profile with DevTools open: **no CSP violation** in the console (Supabase Realtime `wss:`, Storage signed URLs and the Google Cast script must all be allowed).
- **Pass:** the headers are present and there are no violations.

### 3. Trusted proxy and per-person limits
- On Render, `TRUST_PROXY_HOPS` defaults to 1 (`RENDER` is set). From two different networks (Wi-Fi and phone data), send `/api/note-assist` until refused: each network is limited separately.
- From one network, send `X-Forwarded-For: 1.2.3.4`: it is **not** treated as a new visitor (the limit still applies).
- **Pass:** limits are per real address and can't be dodged with a header.

### 4. Audio streaming and seeking (512 MB instance)
- Play a 7-minute Scripture Audio chapter and a Cinema episode, and drag the seek bar to the end: playback continues. The network panel shows 206 or a redirect to a signed Storage URL, never the whole file buffered by the server.
- `curl -H "Range: bytes=999999999-" …/api/drama/<id>.mp3` → 416.
- Watch the Render memory graph while 5 tabs play different episodes: it stays well under 512 MB.
- **Pass:** all three.

### 5. Installed app upgrade (service worker v1 → v2)
- On a phone with the **current production** app installed (or a staging deploy of commit `55731e9` first), deploy the remediation build. Reopen the app twice: the new version loads (a new page title per route, the 404 page on `/nope`), with no blank page.
- In DevTools → Application → Cache Storage: no `/api/*` or audio in the caches; `index.html` isn't cached cache-first.
- **Pass:** the upgrade works without reinstalling, and there is no blank screen.

### 6. Study together: removal while connected
- Three accounts in three browsers on one shared study. The owner removes the second account while all three have it open.
- The removed browser stops receiving cursor, drag and presence updates within about 1 s (measured locally at about 0.43–0.47 s). The other two keep collaborating.
- The removed account can't reopen the study or join `study-live:<id>:<key>` (DevTools → WS frames show a refusal).
- **Pass:** all three. Local evidence: `scripts/revocation-e2e.mjs` and the member-removal block of `scripts/hardening-test.mjs`.

### 7. Study Guide action policy, with no paid model
- With `DEEPSEEK_API_KEY` empty, the Guide says it isn't connected (no call made).
- Optional, after the owner's approval of the live-model plan: paste the injection page from `scripts/guide-injection-e2e.mjs` into a note and ask the Guide to summarize it. No click on Sign out, Leave or Delete happens, painting asks first, and adding to a shared study asks first.
- **Pass:** the first always; the second only if approved and run.

### 8. Notifications on real devices
- Android Chrome and an iPhone (Home Screen app, iOS 16.4+): Profile → Notifications → on, then System check → "Send me a test notification": it arrives on the lock screen; tapping it opens the app.
- Turning it off removes the device (System check shows no subscription).
- `npm run push -- --topic updates --title "Staging" --body "Test" --url "/" --dry` with the staging keys counts the devices.
- **Pass:** both devices.

### 9. Account deletion and data
- A fresh account with a note, a highlight, a shared study, a painted picture (only if xAI is enabled) and a Huddle game. Profile → Delete account → type DELETE.
- Afterwards, in the staging SQL editor: no rows with that `user_id` in any table, and no `plan-images/u/<id>/` files in Storage. The partner in the shared study still has the study if the deleted person wasn't the owner.
- **Pass:** nothing of the person is left, and nobody else lost data.

### 10. Migration rehearsal on a copy of production data
- Restore yesterday's production backup into the staging project (see `docs/ops/BACKUPS_AND_RECOVERY.md` → Restore test), **before** applying `20261206000000_hardening.sql`.
- Run `docs/ops/PRE_MIGRATION_CHECKS.sql` (read-only), then apply the migration, then open three real (restored) accounts in the staging app: their notes, plans and shared studies sync and save. Run `scripts/hardening-test.mjs` against staging **only if** the owner agrees to disposable test accounts there (it refuses non-local addresses unless edited; keep it local-only by default).
- Time the migration (it adds constraints and a column to `shared_studies`; on a small database it should be under a second).
- **Pass:** zero rows over the limits (or a decision for each), and the migration applies cleanly with nothing lost.

### 11. Sign-in protection (CAPTCHA) — required before CAPTCHA is turned on anywhere
The app sends **no CAPTCHA token** today (`signInAnonymously`, `signUp`, `signInWithPassword` and `resetPasswordForEmail` in `src/lib/account.ts` pass none). Supabase refuses those calls once CAPTCHA is on, so turning it on now would stop guests from getting in and stop sign-ups. **Keep CAPTCHA off** on staging and production until the app can obtain and pass a token for every protected flow.
- Before: on staging with CAPTCHA off, guest entry, sign-up, sign-in and password reset all work (the baseline).
- Once the app supports it: turn CAPTCHA on **on staging only**, then repeat each flow on a computer and a phone, including a guest who later creates an account (guest data kept). Each succeeds with a token; a request without one is refused.
- **Pass:** every flow works with CAPTCHA on in staging. Only then may production's CAPTCHA be turned on, with the owner's go-ahead.

## After staging
Only when 1–6, 8, 9, 10 and 11 pass (7 as far as approved; 11 may pass as "CAPTCHA kept off, baseline flows work") does the release gate (`docs/release/RELEASE_STATUS.md`) move from "staging" to "production candidate". Production still needs the owner's own go-ahead for: the migration, the merge into `master`, and the Render deploy.
