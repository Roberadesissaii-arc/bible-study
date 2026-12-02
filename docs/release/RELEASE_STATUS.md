# Bible Study: release status

**The one current release-readiness summary.** Update it in place; don't start a new one.

**Verdict (2 Dec 2026): NOT READY FOR PRODUCTION. Ready for owner-approved staging.**
- **Done:** the security and reliability hardening, master's latest work (Proverbs, teachings, plan views) and the plan-view privacy change are integrated on the branch `integration/staging`. Every local check passes (Gate 1).
- **Blocking production:**
  - staging has never been run (Gate 3);
  - several owner decisions and settings are open (Gate 2);
  - one performance target isn't met.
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
- **On a local stack** (`CLAUDE.md` §6, "Running the local stack again"): `node scripts/hardening-test.mjs | plan-views-test.mjs | together-test.mjs | huddle-test.mjs | push-test.mjs <api> <publishable> <secret>`.
- **Browser suites:** build the app with `VITE_SUPABASE_URL` set to the local stack, serve it with `dist-server`, and run `scripts/mock-providers.mjs 4399` for the Study Guide suites.
- **Not run on this code:** the before/after performance comparison (`docs/release/PERFORMANCE.md` measures the hardening alone).

## Gate 2: owner decisions and settings — OPEN
| # | Decision or action | Where |
|---|---|---|
| 1 | ~~**Push** `integration/staging` to the public repository for staging.~~ Done 2 Dec 2026 (`2575fff`). CI didn't run for it, because the workflow only listed `master`; see Gate 3. | — |
| 2 | **Painted pictures:** viewable by link (now), by signed-in people, or by the owner and study members only; who handles reports and takedowns; whether pictures carry an "AI-generated" label. | — |
| 3 | **Privacy policy and terms:** every `[OWNER TO CONFIRM]`, who runs the app, a contact address, and how long backups keep deleted accounts. Then remove the "Draft" notices on `/privacy` and `/terms`. | `docs/legal/` |
| 4 | **Backups:** answer the dashboard questions, take one export, run one restore test; make an off-site copy of the Storage `media` bucket, `assets/` and `.data/`. | `docs/ops/BACKUPS_AND_RECOVERY.md` |
| 5 | **Media rights, row by row.** Includes remaking the 5 Daniel-trailer assets made on a free ElevenLabs account before releasing The Big Picture, and deciding on the Fish free model and the community voice "Bible Story Teller". | `docs/legal/MEDIA_RIGHTS_REVIEW.md` |
| 6 | **Old test data** from earlier agent checks: whether to remove it (the owner has the read-only queries). | — |
| 7 | **Monitoring:** an external uptime monitor; Render log alerts on `"level":"error"`, `"fatal":true`, `budget_80_percent`, `budget_exhausted` and `budget_unavailable`. | `docs/ops/DEPLOY_RUNBOOK.md` |
| 8 | **Plan views:** keep the guest cap of 200 counts per plan per day, or choose another. | `supabase/migrations/20261207000000_plan_views_private.sql` |
| 9 | **Phones:** move the Notifications group above Settings, or leave it reachable by scrolling. | — |
| 10 | **Optional:** the live-model Study Guide test, with a small DeepSeek token cap. | — |
| 11 | **Optional:** repaint the covers that still have painted-in titles (paid xAI calls). | — |

**Supabase settings to confirm before launch** (dashboard only; they can't be checked from the code):
- Auth: email confirmation for new accounts.
- Auth: CAPTCHA — **keep it off for now.** The app sends no CAPTCHA token, so turning it on would block guest entry and sign-up. It needs app support for every protected flow first, then staging test 11 (`docs/ops/STAGING_TEST_PLAN.md`).
- Auth: a low rate limit for anonymous sign-ins per hour per IP.
- Auth: leaked-password protection.
- Database: daily backups; consider point-in-time recovery.

## Gate 3: staging — STARTED (2 Dec 2026)
- **Found:** a push to `integration/staging` started no GitHub Actions run (the workflow's push filter listed only `master`). Fixed in `455efe1`.
- **First CI run (`455efe1`, run 46987900334): FAILED.** `tests/cinema.test.ts` couldn't load, because `scripts/cinema/audio.ts` asked FFmpeg for its version at import and the GitHub runner has no FFmpeg (the other 24 files, 470 tests, passed; e2e was skipped). The tests use no FFmpeg; the version is now read on first use, with a clear message when FFmpeg is missing or isn't FFmpeg. `tests/cinema-audio.test.ts` checks both (it fails on the old code). Locally: 812/812, and the Cinema files pass with FFmpeg hidden.
- **Second CI run (`99147f8`, run 46993110721):** checks passed; **e2e 50/51.** The e2e journey opens Hebrews 11, whose Scripture Audio metadata a local, git-ignored copy had always served; CI has no storage, so it answered 404 and the browser logged it. The Reader behaved as designed (chapter card). The console check now excuses only Chrome's exact 404 message for a GET `/api/drama/<ID>.json` that really answered 404, and a new check forces that 404 and confirms the chapter card shows. Controls that still fail the run: a missing `.mp3`, another API's 404, a malformed drama id, a 500 on the metadata, a `console.error`, an uncaught exception.
- **Not created yet:** the staging Supabase project and the staging Render service.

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

## Gate 4: production — NOT STARTED
**High priority (found 2 Dec 2026): the live production service deploys `master` on every commit, with no CI gate.** It follows `master`'s older `render.yaml` (`autoDeployTrigger: commit`, health check `/api/health`), and `master` has no workflow file, so nothing is checked before a deploy. Before anything is merged into `master`, set the production service to deploy only after CI passes, and make sure the workflow is on `master`. Not changed yet.

Each step needs the owner's own go-ahead, in this order:
1. Run `docs/ops/PRE_MIGRATION_CHECKS.sql` on production (read-only). Every count should be 0, or each row has been decided.
2. Take a backup export (Gate 2, item 4).
3. **Migrations:** list what production doesn't have yet with `node scripts/db-migrate.mjs --expect <production-ref> --dry`, then apply those files in order. Rollbacks are in `supabase/rollback/`, applied in reverse order.
4. Set the Render environment. The paid budgets stay **empty (off)** until chosen. `ELEVENLABS_LIVE_API_KEY` must **not** be the Bible Cinema key.
5. Merge `integration/staging` into `master`. CI must pass (`checksPass`) before Render deploys.
6. After the first deploy:
   - run the smoke checks and the proxy check in `docs/ops/DEPLOY_RUNBOOK.md` §2, steps 5 and 6;
   - for the first hour, watch the logs for `fatal`, `route_failed`, `budget_*` and `listen_failed`;
   - open `/check` on a phone.

## Known limits a release would ship with
- **Speed:** LCP is above 2.5 s on every page on a throttled phone. Home is 3.6 s and the Reader 3.8 s, down from 12.5 s and 25.8 s. (`docs/release/PERFORMANCE.md`)
- **First deploy only:** a tab of the old version left open across the deploy shows a blank page when it opens a page it hadn't loaded yet, until the person reloads. Deploy at a quiet hour.
- **Study together:** a removed member can still receive live cursor and drag frames for up to about 0.5 s. Saved content stops at once.
- **Study Guide:** its action policy is proven with mock models only.
- **Moderation:** the keyword screen is a first filter, not full moderation.
- **Size limits:** a row already over a size limit can't be saved again; the rest of its batch is still saved. Run the pre-migration checks.
- **Phones:** the Notifications switch starts under the bottom bar on a 390×844 phone.
- **Untested hardware:** real Chromecast, real iPhone and Android notifications, and Samsung/LG TV browsers.
