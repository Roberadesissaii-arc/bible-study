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
| Shared UI | `src/components/` — `DramaPlayer` (Scripture Audio), `CinemaPlayer`, `ListenModes`, `ChapterCard`, `GuidePanel`, `NoteEditor`, `InkNotes`, `NameLink` (hover card for a person), `Select`, `NotesStart` (Notes & Saves start pages), `StudyTeam` ("Study together" preview) |
| Styles | `src/styles/` — `tokens.css` (colours, fonts), `pages.css` (Notes & Saves: `.nb-*`), `studio2.css` (Studio: `.ce-*`, `.st-*`), `home3.css` (Home), `reader.css` |
| Authored data | `src/content/` — people, scenes, plans, `chapter-images.ts`, `cast.ts` (voices, portraits and bios), `pronounce.ts`, `dramas.ts`, `cinema/` (episodes) |
| Logic | `src/lib/` — corpus and refs, `store.ts` / `sync.ts` (local and Supabase sync), `account.ts`, `cinema/` (timeline, validation, estimates) |
| Server | `server/` — `guide-api.ts` (all `/api/*` routes and health), `cinema.ts`, `drama.ts`, `voice.ts`, `runtime.ts` (`admit()` limits), `prod.ts` |
| Scripts | `scripts/` — `paint-missing.mjs` (xAI pictures: `chapters`, `people` and `covers` kinds), `covers.mjs`, `drama-make.ts`, `cinema/*` (engine), `e2e.mjs` |
| Database | `supabase/migrations` (applied), `supabase/pending` (written and tested, **not** applied: the Cinema records), `supabase/rollback` |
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
- 103 unit tests passing;
- 51 of 51 e2e checks passing.

The e2e run refreshes `docs/screenshots/*`, which is expected, so commit them.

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
  - **"Study together":** a **preview only** (Coming soon). It shows faces with open seats and a pop-up with sample cursors ("Miriam · typing…") and a disabled invite link. Real-time collaboration isn't built; it would need Supabase Realtime and shared-study tables.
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

## 7. Ideas the owner has mentioned but not started

- Real "Study together" collaboration, building on the placeholder in `StudyTeam.tsx`.
- More Bible Cinema books after Joshua 2's gates.
