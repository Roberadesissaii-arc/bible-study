# Bible Study — handoff for agents

Read this first. It is the working memory of the project: what exists, how the owner wants things done, what is finished and what is waiting. The README covers features, commands and configuration in more depth. This file covers how to work here.

Repository: private GitHub `Roberadesissaii-arc/bible-study`; branch `master` is the main branch. It was last updated 26 Nov 2026.

---

## 1. What this is

A Bible-study web app built with Vite, React 19, TypeScript, react-router 7, plain CSS, Vitest and a Supabase backend. It has:
- a Reader with Scripture Audio and **Bible Cinema** (dramatized audio episodes);
- an AI Study Guide (DeepSeek);
- notes that can be handwritten in the margin;
- plans, a visual Study Studio, people, a library, maps and practice.

The text is the World English Bible (public domain). Authored material is always labelled and kept apart from Scripture.

- **Development:** `npm run dev` serves the app at http://127.0.0.1:5173. The API routes run inside Vite (`server/guide-api.ts`).
- **Production:** `npm run build && npm run build:server && npm start` (`server/prod.ts`). It reads `.env.local` itself.
- **Health:** `/api/health` shows `true` or `false` for each service key. It never shows a value.

## 2. The owner's rules (follow them always)

**Design.** The owner is very sensitive to layout. Check every visual change in a real browser at 1440×900 and on a narrow screen before saying it's done.
- **Accent:** pink `#FD1843` (`var(--accent)`). There are **no blue, orange or green accents** anywhere, and charcoal is the second colour.
- **Fonts:**
  - headings are sans;
  - *Instrument Serif italic* is for accent words, for example "Write what you *notice*";
  - *Caveat* is for handwriting, such as margin notes.
- **Containers:** equal heights and consistent containers. Sibling cards line up, and tab pages share one height so nothing jumps.
- **Controls:** always use the styled `Select` component, never a native `<select>`. Never show default scrollbars; hide them or style them thin.
- **Layout:** everything is responsive, so check about 390 px, 768 px, 1024 px and 1440 px.
- **Daily items:** the Person of the Day, the verse and the plan of the day change every day (they are date-seeded).

**Safety and money**
- Never print, log or commit API keys. `.env.local` is git-ignored, and the owner fills it in themself. Server keys are **never** `VITE_`-prefixed.
- **Paid audio (ElevenLabs) only with a recorded approval.** Bible Cinema follows the gates in §5, so never generate paid audio, auditions included, without the owner's explicit "approved" for that gate. Report estimates and real charges separately.
- Never claim to have *listened* to audio. Agents can only measure it (loudness, transcripts, durations).
- People voices (character clips) are separate from Cinema voices. Don't mix them.
- Commit and push only when the owner asks. When they do, push to `master`.
- Don't bulk-delete user data or stored media without approval.

**Communication:** the owner writes quickly, often by voice. Read the intent, ask only when it is truly ambiguous, and report plainly what changed and what was verified.

## 3. Map of the code

| Area | Where |
| --- | --- |
| Routes / pages | `src/pages/` — Home, Reader, People, Studio, Plans, Notes, Library, Atlas, Practice, Admin |
| Shared UI | `src/components/` — `DramaPlayer` (Scripture Audio), `CinemaPlayer`, `ListenModes`, `ChapterCard`, `GuidePanel`, `NoteEditor`, `InkNotes`, `NameLink` (hover card for a person), `Select`, `NotesStart` (Notes & Saves start pages), `StudyTeam` (the Study together panel) |
| Styles | `src/styles/` — `tokens.css` (colours, fonts), `pages.css` (Notes & Saves: `.nb-*`), `studio2.css` (Studio: `.ce-*`, `.st-*`), `home3.css` (Home), `reader.css` |
| Authored data | `src/content/` — people, scenes, plans, `chapter-images.ts`, `cast.ts` (voices, portraits and bios), `pronounce.ts`, `dramas.ts`, `cinema/` (episodes) |
| Logic | `src/lib/` — corpus and refs, `store.ts` / `sync.ts` (local and Supabase sync), `account.ts`, `share.ts` (Study together: shared studies, live saving and merging, presence), `cinema/` (timeline, validation, estimates) |
| Server | `server/` — `guide-api.ts` (all `/api/*` routes and health), `cinema.ts`, `drama.ts`, `voice.ts`, `runtime.ts` (`admit()` limits), `prod.ts` |
| Scripts | `scripts/` — `paint-missing.mjs` (xAI pictures: `chapters`, `people` and `covers` kinds), `covers.mjs`, `drama-make.ts`, `cinema/*` (engine), `e2e.mjs` |
| Database | `supabase/migrations` (applied, including `20261128000000_study_together.sql`), `supabase/pending` (written and tested, **not** applied: the Cinema records), `supabase/rollback` |
| Covers | `public/covers/<BOOK>.webp` plus a thumbnail; mapping in `src/data/covers.json` |

## 4. Checks (run all of them before any commit)

```powershell
npx tsc -b
npx eslint .
npx vitest run
npm run build
npm run build:server
npm run e2e
```

The expected results are:
- tsc and eslint clean;
- 121 unit tests passing;
- 51 of 51 e2e checks passing.
- Study together, when it is touched, also has two suites that need a **local** Supabase stack (Docker). They never run against the real project:
  - `node scripts/together-test.mjs <api> <publishable> <secret>`: 45 security, live-update and reminder checks.
  - `node scripts/together-e2e.mjs <app> <api> <publishable> <secret>`: 29 checks with two accounts in two browsers.

  On a freshly started stack, the first run can fail one live-update check while Realtime warms up; run it again.

  See §6 for how to start the stack.

**Timing note (fixed 26 Nov 2026):** the Reader's selection is read from the URL, and react-router 7 applies navigation in a React transition. After a click the URL changes at once, but the action-bar label (`sel-label`) updates 10–25 ms later. The e2e range step used to read the label straight after the Shift-click, so it failed 3 checks on the second computer. It now waits for the label (`scripts/e2e.mjs`). Any new e2e step that reads the selection must wait for the DOM the same way, not just for the URL. The John 3:16 search step had the same race (the chapter text loads separately), and it now waits for the verse text too.

On the second computer `npm run e2e` can't launch Edge by itself, so start headless Edge first (README, Testing).

The e2e run refreshes `docs/screenshots/*`, which is expected, so commit them.

To try things with sample data without touching the live Supabase project, start `bible-dev-local` from `.claude/launch.json`. It runs `npm run dev -- --mode e2e --port 5175`, so cloud sync and server storage are off and everything stays in that browser. The normal dev server syncs guests to production.

For quick visual checks of a fresh, empty profile, see `.data/shots/shot.mjs` on the original computer (puppeteer-core and Edge). Or use any headless browser against the dev server.

## 5. Bible Cinema: how production works

Bible Cinema is dramatized episodes, separate from word-for-word Scripture Audio.

**Where things live**
- Scripts: `src/content/cinema/*.ts`
- Logic: `src/lib/cinema/`
- Engine: `npm run cinema -- <id> validate|estimate|remix|generate|verify|segments|publish`

**Gates:** each gate needs the owner's own "approved" in chat, recorded in `.data/cinema/approvals.json`.
1. Plan and script
2. Paid sample, with a hard cap
3. Full episode
4. Publication

**Paid-call guard:** paid calls go only through `scripts/cinema/eleven.ts`. That needs all three of:
- `CINEMA_ALLOW_PAID=1`;
- a matching approval;
- a reservation in the account-wide ledger `.data/cinema/ledger.json`. The plan allows 40,000 credits a month, renews on the 26th, and keeps a floor of 2,000.

**Status on 26 Nov 2026**
- **Daniel 1–12:** scripted, produced, verified (transcripts match the scripts at 97.6–99.9%, with no stage directions spoken) and **published**. They are in Supabase Storage under `cinema/<id>/v1/` with a `published.json` pointer. Job `daniel-2026-11` used about 18,900 credits against its 30,000 cap.
- **Joshua 2 "The Scarlet Cord":** Gate 1 is done (script, registries, zero-credit reference remix). **Gate 2 (a paid sample) is waiting for the owner's approval.** Don't start it on your own.
- The Joshua 2 reference pack has approved takes, and two voices are approved:
  - Rahab = `HBDoL4wkcalemIO0nUAu`;
  - spy = `kTSNDDkx34wKsrujmdm1`.

  Never regenerate those takes.
- **Not done:** the Daniel 3 Scripture Audio narration re-record, and applying `supabase/pending/20261127000000_cinema.sql` to production. Both need the owner's go-ahead.

**Important when moving computers:** `.data/` (the ledger, approvals, renders, stems, logs) and `assets/` (original full-size art, the reference pack) are **git-ignored**, so they live only on the original computer. On a new computer, published episodes still play, because they're served from Supabase. But **don't run paid generation there** until the owner copies `.data/cinema/ledger.json` and `approvals.json` over. Without them, the spending guard can't see what was already spent this month.

On the second computer (checked 26 Nov 2026), `.data/cinema/` and `assets/` are **missing**, and `.data/` holds only `records/`. Keys, FFmpeg 9 and Edge are present.

**Dev-server caution:** on `npm run dev`, a request from localhost *without* a sign-in token counts as the owner (`admit()` in `server/runtime.ts`). That means `POST /api/voice` can make new paid ElevenLabs clips outside the Cinema guard. A signed-in guest gets `account_required` instead. When testing in a browser, block `POST /api/voice` and `/api/plan-image`, or play only clips that return `cached: true`.

## 6. Recent work (26 Nov 2026)

- **Notes & Saves** (`/notes`)
  - **Start pages:**
    - Notes: a dark hero with steps, plus an example note on Daniel 3:17–18 with a handwritten margin remark.
    - Highlights: a small page of Psalm 23 with verse 1 marked by a highlighter stroke.
    - Bookmarks: floating reference chips.

    Each of these has three short points.
  - **Height:** all three share one height, `clamp(460px, 100vh − 340px, 620px)`, so switching tabs doesn't jump.
  - **Search bar:** the search and tag bar appears only once notes exist.
- **Study Studio**
  - **Title:** the study title is plain serif italic text; it becomes an input only after a click (Enter, Escape or blur leaves it).
  - **Empty canvas:** a picture of a passage, a person and a note, joined by dashed links.
  - **"Study together":** this was a preview at first; it is **working now** (see the Study together entry below). The original preview: It shows faces with open seats and a pop-up with sample cursors ("Miriam · typing…") and a disabled invite link. Real-time collaboration isn't built; it would need Supabase Realtime and shared-study tables.
- **Home**
  - **Hero:** "Continue reading" and the recent chapters sit side by side.
  - **Chapter panel:** a tick per chapter.
  - **Plan of the day:** changes daily.
  - **Guests:** they can play the Person of the Day clip without signing in.
- **Covers:** new covers for Hebrews, Proverbs, Romans, 1, 2 and 3 John, 1 Peter, James, 1 and 2 Corinthians and Philippians.
- **Study Guide "AI isn't connected" on another computer:** the cause was that `npm start` didn't read `.env.local`. Fixed in `server/prod.ts`. `/api/health` was added, and the error messages now name the cause:
  - `not_configured` means the key is missing;
  - `key_rejected` means the key is invalid;
  - "Couldn't reach this site's server".

  In production the Guide also requires sign-in (`sign_in_required`), which is intended.
- **Players**
  - **View switch:** waveform or bars, remembered.
  - **Waveform fit:** it fits its width, so the fill follows the playhead.
  - **Character chips:** they use `NameLink` hover cards.
  - **Cast:** shows 2 faces plus "+N more".
  - **Controls:** back 10, forward 10 and speed in both players.

### Second computer: onboarding check and phone top bar (26 Nov 2026, later)

- **Phone top bar** (`src/styles/shell.css`): at 390 px the bar needed 404 px but had 374, so the Study Guide button was cut off at the right edge on every page. The fix applies only to phones and keeps every button at 42 px:
  - **≤ 480 px:** gaps go to 6 px and side padding to 10 px, the pill's chevron is hidden, and the passage pill may shrink (its label gets an ellipsis).
  - **≤ 420 px:** the two-letter book badge is hidden, since the label repeats it.

  Measured on six pages at 320–1440 px: nothing overflows, and Study Guide is always fully on screen. At 360–390 px "Daniel 3" shows in full and "Revelation 1" shows in full from 390 px; at 320 px the label is only a few letters wide. 768 px and up are unchanged.
- **Notes & Saves filters and cards** (`src/pages/Notes.tsx`, `.nf-*` in `src/styles/pages.css`, card styles in `src/styles/more.css`). This session made a first version; the owner then **chose the version from an outside edit at 15:14**, which is what's in the code now:
  - **Panel:** every tab with saved items gets one white bordered panel, holding a grey search field, a filter `Select` and a black **Export my data** button. Below them, behind a hairline, is a status line reading "7 notes", or "3 of 7 notes" with **Clear filters ×** on the right.
    - **Notes** filter by tag: "All tags" with the total, **Tags** sorted by use with counts, and **Untagged**.
    - **Highlights and Bookmarks** search by passage reference and filter by book.
  - **Phone:** the search field takes its own row.
  - **Cards:** an icon tile, the title and a reference chip in a `saved-head`. Each card has the passage in a grey reading box, and a `saved-foot` with tags or the date and the actions ("Open passage" in black). The tags on a note are chips that filter by that tag.
  - **`Select`** gained three optional, backward-compatible props: `icon`, `popClassName` and `align="end"`. It also tracks whether the pointer or the keyboard is moving the highlight.
  - **Known side effect:** **Export my data** now appears only when the open tab has saved items (it used to sit in the page title). A profile with only bookmarks can't export from the empty Notes tab.
  - **Small oddity:** the tag button centres its label far from its icon.
  - **Checked** at 1440 and 390 with sample notes on `bible-dev-local`. No console errors; all checks pass.
- **New covers for 1 Chronicles and Philemon** (2 xAI calls, approved by the owner in chat). Briefs are in `scripts/paint-missing.mjs` under covers. Output: `public/covers/` at 1600 px, thumbnails at 640 px. Originals are in `assets/generated/covers-1CH.jpg` and `covers-PHM.jpg` (git-ignored, this computer only).
  - **1 Chronicles:** the ark brought up to Jerusalem with music (1 Chr 15–16). It uses the shared `ARK` description, with David in a linen ephod dancing. The cherubim came out looking like baby cupids; repainting it is another paid call if the owner wants that.
  - **Philemon:** Paul, in chains and drawn to match his portrait, hands the sealed letter to Onesimus, who matches the `PHM-1` chapter picture.

  To replace a cover, move the old `.webp` and thumbnail out first, because the painter skips files that already exist. Then run `node scripts/paint-missing.mjs --dry-run --only <ID>`, and run it again without `--dry-run`.
- **Study Guide "not working": solved (26 Nov 2026).**
  - **Real cause:** a **Windows User environment variable** `DEEPSEEK_API_KEY` held an old, revoked key ending `368c`. Vite's `loadEnv` and `server/prod.ts` both let process/host variables win over `.env.local`, so the new key in `.env.local` (ending `0c2e`) was never used.
  - **Correction:** an earlier note here blamed the key in `.env.local`. That was wrong, because the test had read the key the way Vite does and so picked up the Windows variable.
  - **Fix:** with the owner's approval, the Windows variable was deleted. With it gone, Vite loads `…0c2e`.
  - **Verified:** DeepSeek `/models` returns 200 and lists `deepseek-flash` (DeepSeek-V4.1-Flash); the balance was USD 6.01. A streamed chat request in the Guide's format (thinking on, tools included) returned 200 with an answer.
  - **Restart rule:** programs started before the deletion still hold the old key. The owner's dev server on 5173 was started from Windows Terminal, so close Windows Terminal completely, reopen it and run `npm run dev`. `$env:DEEPSEEK_API_KEY` should then print nothing.
  - **Checking a key in future:** test the value the server actually uses, and also check `[Environment]::GetEnvironmentVariable('<NAME>','User')` and `'Machine'`. `/api/health` only says whether a key is *present*.
- **New covers for Revelation, Colossians and 1 Thessalonians** (3 xAI calls, approved by the owner in chat). Briefs are in `scripts/paint-missing.mjs`. Originals are in `assets/generated/`.
  - **Revelation:** uses `REV_STYLE`, to match its chapter pictures. The new Jerusalem comes down over the glassy sea while the aged John kneels on Patmos.
  - **Colossians:** Tychicus reads the letter at Colossae, with Onesimus (described as on the Philemon cover), under stars circling one light (Col 1:17).
  - **1 Thessalonians:** mourners above Thessalonica's harbour at dawn look up as an angel raises a trumpet (1 Thess 4:13–18). The tomb came out open, echoing Easter.
  - **Crop focus:** `BookCover` now has a small `FOCUS` map (`COL`, `1TH`), so tall Library and Home cards crop toward the people rather than the middle. Add a book there when its subject sits far right.
  - **Painter note:** the first run stopped with "XAI_API_KEY is not set" because `.env.local` was briefly unreadable (same size and save time a moment later, probably another program holding the file). The retry worked, and nothing was charged for the failed run.
- **Study together is working (26 Nov 2026).** Two or more accounts share a study and edit it live. The migration is applied to production (owner approved), verified read-only there afterwards.
  - **How it works:**
    - **Database** (`supabase/migrations/20261128000000_study_together.sql`): `shared_studies` holds the canvas JSON plus a `version`; `study_members` has an owner or editor role and a display name; `study_invites` holds 64-character random codes. Security-definer functions handle sharing, joining, leaving, removing someone, replacing the link and stopping sharing.
    - **Who can do what:** guests (anonymous accounts) can't share or join. Members may update only `data` and `updated_at`, and a trigger bumps `version` and records `updated_by`. Studies are capped at 12 people.
    - **Engine** (`src/lib/share.ts`): shared studies sit in `studioStore` with `study.shared = { role, ownerId }`, so every Studio feature works on them, and `sync.ts` leaves them out of the private `studies` table.
    - **Saving** is "update … where version = base". If someone else saved first, their version is fetched, merged with `merge3` in `studio.ts` (card by card, field by field; when both changed the same field, this side wins) and saved again. Realtime announces each save, and the receiver fetches and merges the same way.
    - **Undo and redo** are merge-based too, so undoing your own change never removes a collaborator's work.
    - **Each person keeps their own view.** Presence (who is here, which card they are on), cursors and live dragging go over the Realtime channel `study-live:<id>` and are never stored.
    - **Note cards** in a shared study carry `noteTitle`, `noteBody`, `noteBy` and `noteByName`. The author's edits update the copy; others see it read-only as "<name>'s note". Exports and handouts still include only your own notes.
    - **On sign-out**, shared studies leave the device and come back on the next sign-in.
    - **Study Guide** (`add_to_study` in `src/lib/guide/run.ts`): in the Studio, when the open study is shared or empty, the Guide fills it instead of making a new private study. (The first version made a new one, which took the owner off the shared canvas, so the partner saw nothing.)
      - An empty study with a default name ("My study", "Untitled study") takes the topic's name and is arranged and fitted.
      - A shared study that already has cards gets new cards without re-arranging what people placed, unless the Guide is building that study in the same conversation.
      - A private study with cards still gets a fresh canvas, as before.
  - **UI** (`StudyTeam.tsx`, `.st-*` in `studio2.css`, cursors and the peer outline in `StudioCanvas.tsx`):
    - **Not shared yet:** the panel explains it and offers "Share and copy invite link". Guests get the sign-up dialog with a new "Study together" reason.
    - **Owner:** the link with Copy, **New link** (the old one stops working), members with "here now", removing someone, and **Stop sharing** (with a confirm step; the owner keeps the study).
    - **Editor:** the members list and **Leave**.
    - **The button:** a plain white pill ("Study together", like Export) until the study is shared. Then it becomes a charcoal **Live** pill with real faces (softly ringed), a pink live dot that pulses while saving (grey when offline) and the number of people here now.
    - **Everywhere:** the header says "Shared · saves for everyone"; the studies list has a "Shared" badge.
    - **Joining:** `/studio?join=<code>` joins, asking guests to sign in first, then tidies the address bar.
  - **Tested:**
    - 12 new unit tests (`tests/together.test.ts`).
    - 40 security and live-update checks against a local Supabase, with 4 accounts including a guest and an outsider.
    - 26 end-to-end checks with two accounts in two browsers: share, join, live move and add, simultaneous edits, the Study Guide filling the shared study (no new private one; the partner sees it), cursor, peer card, note copy, refresh, phone panel, leave, stop sharing, no console errors.
    - All the normal checks.
  - **Running the local stack again:**
    - Start Docker Desktop.
    - Install the CLI into any scratch folder with `npm i supabase@2.122.1`, run `npx supabase init`, set `enable_anonymous_sign_ins = true`, and copy `supabase/migrations/*.sql` into its `supabase/migrations`.
    - Run `npx supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,mailpit,postgres-meta`, then `npx supabase status` for the keys.
    - For the two-browser test, run the app with `VITE_SUPABASE_URL=http://127.0.0.1:54321`, the local `VITE_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_URL` and `SUPABASE_SECRET_KEY` pointing at the local stack, on port 5176. Process variables override `.env.local`.
  - **Not built (possible next steps):**
    - Typing indicators.
    - Per-person colours beyond the pink and charcoal shades.
    - An activity history.
    - Invite by email, which would need email sending.
- **Work from another session, committed as is (26 Nov 2026), owner's choice:**
  - **What it is:** Study together notifications (`src/components/StudyNotifications.tsx`, wired into `Shell.tsx`) and drawing on the canvas (`src/components/CanvasInk.tsx`, used by `StudioCanvas.tsx`, `study.strokes`). It also includes the rich man and Lazarus scene pictures and edits to the People and Scenes pages.
  - **Its migration** `supabase/migrations/20261129000000_study_notifications.sql` (adds `study_members.reminder_id` and the notify/dismiss functions) **is applied to production**.
    - The other session had already applied it. `npm run db:migrate` reported it as already applied on 26 Nov 2026, and the column and functions were then checked read-only on the live project: non-owners get `not_owner`, and visitors who aren't signed in are refused.
    - It was also re-tested on the local Supabase stack. The notification checks in `scripts/together-test.mjs` and the reminder checks in `scripts/together-e2e.mjs` all pass.
  - **Not reviewed:** this session didn't review that work. At commit time it passed every check, with one ESLint warning in `StudioCanvas.tsx` (an extra `study.strokes` hook dependency).
- **Huddle: a live Bible quiz (26 Nov 2026).** Our own game; Kahoot was the owner's reference, but the name, look and colours are ours. One person hosts on a big screen, and players join on their phones with a 6-digit code. No account is needed, because guests (anonymous Supabase users) can host and play.
  - **Where:**
    - Practice & Review → **Huddle** tab (`?tab=huddle`): `HuddleHome` in `src/pages/Huddle.tsx`.
    - `/play` is the join page (`/play?pin=123456` pre-fills the code).
    - `/play/:gameId` is the game: the host's stage or a player's phone screen, depending on `host_id`.
    - `nav.ts` counts `/play` as Practice & Review.
  - **Quizzes** (`src/content/quizzes.ts`):
    - **Ready-made sets** come from the multiple-choice practice questions: By faith, In the beginning, The Gospels, Psalms & wisdom, The early church, Old Testament tour, Mixed bag. The question bank lists the right option first, so options are shuffled deterministically (`shuffled(…, q.id)`), and a unit test proves every answer still points at the right option.
    - **The Study Guide's tool `create_quiz`** (spec in `src/lib/guide/spec.ts`, runner in `run.ts`) writes 4–15 questions. Each needs 2–4 distinct options, a valid answer index and a passage that parses; invalid ones are skipped and reported.
    - **Saving:** Guide quizzes go in `quizzesStore` (this device only, `bible-study.v1.quizzes`, up to 30), shown first with a "Study Guide" mark, and the Guide opens `/practice?tab=huddle&quiz=<id>`.
    - **Starters:** the Practice page's Guide starters include "Make a Huddle quiz on Ruth".
    - **Restart needed:** the Vite plugin loads the server's tool list at start, so the dev server must be restarted to offer `create_quiz`.
  - **Database** (`supabase/migrations/20261130000000_huddle.sql`, **applied to production on 26 Nov 2026** with the owner's OK; afterwards a temporary guest hosted and ended a live test game, the host could read the answer key, a visitor who isn't signed in was refused, and the guest was deleted):
    - **Tables:** `huddle_games` (code, state lobby → question → reveal → leaderboard → ended, and the open question without its answer), `huddle_questions` (the answer key; host only), `huddle_players` (nicknames unique per game, case-insensitive, and scores) and `huddle_answers` (one per player per question).
    - **Functions:** `huddle_create`, `huddle_join`, `huddle_advance`, `huddle_answer`, `huddle_remove_player` and `huddle_end` check who is asking. Nobody writes to the tables directly.
    - **Scoring** happens in `huddle_answer` from the server clock: a correct answer earns 500–1000 by speed, plus 100 per streak (up to 500). Answers more than 1.5 s past the time limit are refused.
    - **Limits:** up to 30 questions, 100 players, 3 games per host at once. Games idle for 6 hours count as ended.
  - **Client** (`src/lib/huddle.ts`):
    - `useGame` keeps a live view through Realtime (game row, players, answers), with a 4-second safety refresh.
    - `useCountdown` counts each question from when the screen saw it. The host closes the question when time is up or everyone has answered.
    - **Bug found by the three-browser test and fixed:** a stale answer count once closed the next question instantly. The count is now tied to its question number, and a new question's countdown starts full on the first render. A regression check is in the e2e test.
  - **Design** (`src/styles/huddle.css`, pink and charcoal only):
    - The host's screen is a dark stage, with the code in a huge white card, players appearing as chips, a timer ring and lettered A–D tiles (pink, charcoal, deep rose, grey; not Kahoot's shapes or colours).
    - The reveal shows counts with the right tile ringed; then the leaderboard, and a podium at the end.
    - Phones get big tiles (letter above the words), Locked in, Correct with +points, Not this time with the answer and its passage, and the final place.
    - The Practice tabs scroll sideways on phones. State classes are `hd-s-*`, because the app already has a global `.reveal` style.
  - **Tested on a local Supabase stack:**
    - `node scripts/huddle-test.mjs <api> <publishable> <secret>`: 41 security and scoring checks with four guests.
    - `node scripts/huddle-e2e.mjs <app> <api> <publishable> <secret>`: a whole game in three browsers, a host at 1440 and two phones at 390; 19 checks.
    - `tests/huddle.test.ts`: 5 unit tests.
- **Practice → Review saved verses, redesigned in the Notes & Saves style (26 Nov 2026)** (`src/components/ReviewSaved.tsx`, `.rv-*` in `src/styles/pages.css`, built on the `.nb-*` start-page classes):
  - **Nothing saved yet:** a start page like the Notes one. The dark hero (Psalms cover) reads "Hide the word in your *heart*", with three steps (Bookmark a verse, Recall it, Reveal and check) and Start in John 3 / Open the Reader. Next to it, the dotted panel shows an example memory card of John 3:16, marked Example, with a Caveat margin note.
  - **With saved verses:**
    - **Flashcard:** a dark card with "Saved verse N of M", New or "Reviewed 2× · yesterday", and the reference large. The words stay hidden behind soft lines until **Reveal**; light serif text, centred. Buttons: **I knew it** (enabled after revealing; records the review), Skip, Open in Reader.
    - **Queue:** the dotted panel with "Your queue", today's progress bar, and one row per bookmark, never-reviewed first, each marked New or with a count and when. Clicking a row opens that verse. A link goes to all bookmarks in Notes & Saves.
    - Both sides share the Notes start-page height, and stack below 900 px.
  - **Checked** at 1440, 1024, 768 and 390: the reveal, I knew it and queue flow work, nothing spills off the screen, and there are no console errors.
- **Studio canvas: right-click menus, easier-to-follow connections, tidier toolbar (26 Nov 2026).**
  - **Right-click** (or Shift+F10 / the Menu key on a focused card or connection label) opens the shared `ContextMenu`. The menus are built in `Studio.tsx` (`menuFor`); the canvas only reports the target through `onMenu(target, x, y)`.
    - **Cards:** an Edit item that opens the inspector on the right field. Notes: Edit note (yours) or Read note, plus Open in Notes & Saves. Prompts: Edit prompt. Pictures: Edit caption, Open picture, Paint it again. Passages: Open in Reader, Add a note card, Show details. People: Open profile.
    - **Every card also has:** Connect to another card, Duplicate (not note cards), Center on screen, and Delete card with Undo.
    - **Connections:** Edit label, Reverse direction, Delete connection.
    - **Empty canvas:** Add a passage, Add a note card here, Add a prompt here, Add a picture, Fit to screen, Auto-connect.
    - **New helper:** `duplicateCard` in `studio.ts`.
  - **Following connections:**
    - Hovering a card, or selecting one, lights up only its connections: solid pink, thicker, with an arrowhead, and the labels become solid pink chips. Every other connection fades to 10%.
    - While hovering, unrelated cards fade to 38% and connected cards get a pink-tinted border.
    - Hovering a connection or its label lights up that one connection and its two cards.
    - Arrowheads use SVG markers (`arr-published`, `arr-personal`, `arr-hot`). The classes are `.canvas.focusing`, `.canvas.hovering`, `.hot` and `.near` (`studio3.css`).
  - **Toolbar:**
    - Auto-connect and Clear moved out of the top bar into a pill at the canvas's bottom-left (`.canvas-actions`, the same pill as the zoom controls bottom-right). Auto-connect there is solid pink. In Outline view they are hidden, and Auto-connect is still in the canvas right-click menu.
    - `.sb-name` keeps `min-width: min(100%, 520px)`, so the toolbar wraps to two rows instead of cutting the study title.
  - **Study together, redesigned in white** (owner's references), in the house colours only:
    - **Button:** a face stack plus two lines. Before sharing it shows three illustrated placeholder faces (Ruth, David, Miriam), a "+", and "Study together / Invite your group". Once shared, the real faces, "+N", and "Study team · N members · N here" with a pink live dot. Hovering a face shows the name.
    - **Panel:** "Active members" with a count, a Live chip, and a + button (copy invite link). A search box appears with more than 3 members. Rows show a face with a pink online dot, the name, "Here now" or "Away", and an OWNER or CAN EDIT badge; for the owner, Remove replaces the badge on hover.
    - **Bottom tile:** the invite link with Copy (owner), or the study with its faces (editor). The status line, New link, and Stop sharing or Leave stay.
    - **Photos:** a member's account photo (https only) is passed through presence and never stored; everyone else gets a coloured initial.
- **e2e back to 51 of 51:** the Hebrews 11 range step now waits for the selection label instead of reading it before React renders (see §4). The app itself was fine; selecting by hand always worked.
- **Open findings from the page-by-page check** (not fixed; waiting for the owner's choice):
  1. At 1440 the Study Guide panel covers the right side of the sign-up dialog it opens for guests.
  2. Covers with painted-in text show their title twice: Exodus, John, Acts ("HOIY SPIROST"), Isaiah, Mark, 1 Kings, 2 Kings. Regenerating them is paid. (1 Chronicles, Philemon, Revelation, Colossians and 1 Thessalonians are done.)
  3. The round "more" scroll arrow covers the last row in Practice (question numbers), Rahab's key passages and the Scene text.
  4. Smaller items:
     - the phone Reader toolbar wraps into three rows;
     - the device-voice player has no speed control, and previous/next stay dimmed until play;
     - the chapter ticks merge into a line on long books;
     - Practice says "0/87" while Home says "0/93";
     - `/admin` shows "Loading…" for about a second.
- **Test data left in production Supabase** by the check (the dev server syncs): a few anonymous guest profiles, plus one note ("Test note (agent check)"), a highlight and a bookmark on Psalm 23:1. Remove them only if the owner asks.

## 7. Ideas the owner has mentioned but not started

- More Bible Cinema books after Joshua 2's gates.
