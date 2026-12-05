# Bible Study — handoff for agents

Read this first. It is the working memory of the project: what exists, how the owner wants things done, what is finished and what is waiting. The README covers features, commands and configuration in more depth. This file covers how to work here.

Repository: **public** GitHub `Roberadesissaii-arc/bible-study`; branch `master` is the main branch. It was last updated 26 Nov 2026.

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
- **Hosting (owner chose Render, 1 Dec 2026):** `render.yaml` (one Node web service, `0.5c-512mb`, region `oregon` next to Supabase in AWS us-west-2, auto-deploy on every push to `master`, health check `/api/health`) and `.node-version` (24). Setup steps in README → Deploying → Render. Not created on Render yet: the owner signs in and adds the Blueprint and keys.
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
- **Which service makes which audio (owner, 29 Nov 2026):** **Bible Cinema uses ElevenLabs; Scripture Audio uses Fish Audio** (one narrator, Bible Story Teller; `engine: "fish"` in `dramas.ts`). Scripture Audio already recorded with George on ElevenLabs (Daniel 3, Hosea 1–14, Job 1–17) stays as it is unless the owner asks.
- **Paid audio (ElevenLabs) only with a recorded approval.** Bible Cinema follows the gates in §5, so never generate paid audio, auditions included, without the owner's explicit "approved" for that gate. Report estimates and real charges separately.
- Never claim to have *listened* to audio. Agents can only measure it (loudness, transcripts, durations).
- People voices (character clips) are separate from Cinema voices. Don't mix them.
- Commit and push only when the owner asks. When they do, push to `master`.
- Don't bulk-delete user data or stored media without approval.

**Communication:** the owner writes quickly, often by voice. Read the intent, ask only when it is truly ambiguous, and report plainly what changed and what was verified.

**Documentation and reports (owner, 2 Dec 2026)**
- **Where reports go:** a completed major task may produce a report, but never in the repository root. The root holds only project files (README, CLAUDE.md, AGENTS.md, configuration).
  - `docs/release/`: the release status, performance, and their `evidence/`.
  - **Security audits never go in git** (the repository is public): audits, findings with reproduction steps and notes on the production project's state live in `../bible-study-private/` on the owner's computer. `.gitignore` blocks `docs/security/` and `docs/private/`. Public docs may summarize what was fixed, without attack details.
  - `docs/ops/`: deployment, staging, recovery and operations.
  - `docs/legal/`: privacy, terms and media rights.
- **Update before you add:** check whether an existing document should be updated instead of writing a new one.
- **One release status:** `docs/release/RELEASE_STATUS.md` is the single authoritative release-readiness document. Keep it current.
- **Consolidate:** when a report is superseded, fold what still matters into the current document and remove the old one.
- **Ask first** before deleting anything that might be historical evidence or the owner's own work.
- **No temporary artifacts in the repository:** debug files, one-off scripts, temporary patches, scratch screenshots and logs go in the session scratchpad. Keep reusable tests, migration utilities and maintenance scripts.
- **Keep it in sync:** documentation must match the current code. When a file moves, update every reference to it.

## 3. Map of the code

| Area | Where |
| --- | --- |
| Routes / pages | `src/pages/` — Home, Reader, People, Studio, Plans, Notes, Library, Atlas, Practice, Admin |
| Shared UI | `src/components/` — `DramaPlayer` (Scripture Audio), `CinemaPlayer`, `ListenModes`, `ChapterCard`, `GuidePanel`, `NoteEditor`, `InkNotes`, `NameLink` (hover card for a person), `Select`, `NotesStart` (Notes & Saves start pages), `StudyTeam` (the Study together panel) |
| Styles | `src/styles/` — `tokens.css` (colours, fonts), `pages.css` (Notes & Saves: `.nb-*`), `studio2.css` (Studio: `.ce-*`, `.st-*`), `home3.css` (Home), `reader.css`, `phone.css` (every phone layout, ≤ 600 px, loaded last; see §6 "Phones and the installed app") |
| Authored data | `src/content/` — people, scenes, plans, `teachings.ts` (teachings and podcasts, empty for now), `chapter-images.ts`, `cast.ts` (voices, portraits and bios), `pronounce.ts`, `dramas.ts`, `cinema/` (episodes) |
| Logic | `src/lib/` — corpus and refs, `store.ts` / `sync.ts` (local and Supabase sync), `account.ts`, `share.ts` (Study together: shared studies, live saving and merging, presence), `cinema/` (timeline, validation, estimates) |
| Server | `server/` — `guide-api.ts` (all `/api/*` routes and health), `cinema.ts`, `drama.ts`, `voice.ts`, `runtime.ts` (`admit()` limits), `prod.ts` |
| Scripts | `scripts/` — `paint-missing.mjs` (xAI pictures: `chapters`, `people` and `covers` kinds), `covers.mjs`, `drama-make.ts`, `cinema/*` (engine), `e2e.mjs` |
| Database | `supabase/migrations` (applied, including `20261128000000_study_together.sql`), `supabase/pending` (written and tested, **not** applied: the Cinema records), `supabase/rollback` |
| Covers | `public/covers/<BOOK>.webp` plus a thumbnail; mapping in `src/data/covers.json` |
| Documentation | `docs/release/` (`RELEASE_STATUS.md`, `PERFORMANCE.md`), `docs/ops/` (deploy, staging, backups, migration checks), `docs/legal/`, `docs/supabase-setup.md`, `docs/trailers/`. Security reports are private and never in git (§2). |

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
- 175 unit tests passing;
- 51 of 51 e2e checks passing.
- Study together, when it is touched, also has two suites that need a **local** Supabase stack (Docker). They never run against the real project:
  - `node scripts/together-test.mjs <api> <publishable> <secret>`: 45 security, live-update and reminder checks.
  - `node scripts/together-e2e.mjs <app> <api> <publishable> <secret>`: 29 checks with two accounts in two browsers.

  On a freshly started stack, the first run can fail one live-update check while Realtime warms up; run it again.

  See §6 for how to start the stack.

**Timing note (fixed 26 Nov 2026):** the Reader's selection is read from the URL, and react-router 7 applies navigation in a React transition. After a click the URL changes at once, but the action-bar label (`sel-label`) updates 10–25 ms later. The e2e range step used to read the label straight after the Shift-click, so it failed 3 checks on the second computer. It now waits for the label (`scripts/e2e.mjs`). Any new e2e step that reads the selection must wait for the DOM the same way, not just for the URL. The John 3:16 search step had the same race (the chapter text loads separately), and it now waits for the verse text too.

**Practice is dealt at random (fixed 5 Dec 2026):** a Practice round mixes every question type, so the e2e practice step failed whenever the round opened on a Sequence or Match question. It now deals new rounds (`.q-new`) until a multiple-choice question shows.

On the second computer `npm run e2e` can't launch Edge by itself, so start headless Edge first (README, Testing).

The e2e run refreshes `docs/screenshots/*`, which is expected, so commit them.

To try things with sample data without touching the live Supabase project, start `bible-dev-local` from `.claude/launch.json`. It runs `npm run dev -- --mode e2e --port 5175`, so cloud sync and server storage are off and everything stays in that browser. **Since the post-launch remediation (F23)** the normal dev server is also cloud off whenever `.env.local` points at the production project (`server/dev-guard.ts`): nothing is synced, stored or deleted there, and it prints a warning. `DEV_ALLOW_PRODUCTION=1` connects on purpose; a staging project is used as configured.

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

**Hosea (started 27 Nov 2026; owner's choices in chat):** Scripture Audio for all 14 chapters this month; Bible Cinema scripts written now for free, and the paid Cinema episodes after the 26 Dec renewal. In Cinema, Hosea delivers the LORD's words (no voice is cast as God), and there's one episode per chapter, like Daniel.
- **Scripture Audio, Hosea 1–14:** written in `src/content/dramas.ts` (HOS-1 … HOS-14, made by `scratchpad hosea_dramas.py` from the WEB text). The same narrator (George), opening sound and rules as Daniel 3, with short directions and 2–3 scene chips per chapter. `tests/dramas.test.ts` proves every verse is the WEB text word for word (15 chapters pass).
- **Free estimate** (`npm run drama:make -- HOS-n --dry`): 964 / 1,710 / 541 / 1,332 / 1,036 / 780 / 1,108 / 957 / 1,291 / 1,165 / 897 / 897 / 1,167 / 732, which comes to **about 14,600**. The real cost should be nearer 13,700, because the opening sound is made once and reused, while each estimate counts it.
- **Account on 27 Nov:** 20,198 of 40,000 used (555 more than after the Huddle sounds, from listening on the dev server); 19,802 left, renews 26 Dec, floor 2,000.
- **Hosea 1 recorded and published (27 Nov 2026, owner: "Hosea 1 first", cap 1,200; approval in `.data/cinema/approvals.json`, job `hosea-scripture-audio-2026-11`).** `drama/HOS-1.mp3` + `.json` in Storage: 2:04, 3 parts, −16.4 LUFS, peaks −1.9 dBTP.
  - **Transcript (measured, never listened to):** 330 words; all Scripture words heard as written. The 3 "differences" are the transcriber's own label for the opening sound ("soft background music"), and no direction was read aloud.
  - **Cost, measured on the account:** 20,198 → 21,037, so **839 credits** (estimate 964). The ledger's outside spend is set to 20,327, so with the Huddle job's 710 it matches the account.
  - **FFmpeg 9 fix:** the first run recorded everything, then the mix stopped, because FFmpeg 9 removed `-filter_complex_script`. `drama-make.ts` and `scripts/cinema/mix.ts` (through `filterFile()` in `scripts/cinema/audio.ts`) now use `-/filter_complex <file>` on FFmpeg 7 and later (and on "N-…" development builds), and the old option on older ones. The rerun reused every recording.
- **Hosea 2–14: NOT recorded,** waiting for the owner to listen to Hosea 1 and approve the rest with a cap (estimates above; about 12,700 for 2–14). `drama:make` uploads each finished chapter to Storage (`drama/HOS-n.*`), so recording a chapter also publishes it. It is not routed through `scripts/cinema/eleven.ts` or the ledger: measure the balance before and after (`npm run huddle:sounds -- status`, free) and record the spend in `.data/cinema/ledger.json` as outside spend.
- **Player fallback:** a chapter with an entry in `dramas.ts` but no recording yet used to show nothing in the listen area. `DramaPlayer` now takes a `fallback` (the Reader passes the ordinary `ChapterCard`) and shows it when `/api/drama/<id>.json` is 404. Checked on Hosea 1.

- **Hosea 2–14 Scripture Audio recorded and published (27 Nov 2026, owner: "Record 2–14", cap 14,000):** 11,588 credits measured. Transcript match per chapter: 99.7 / 97.2 / 99.3 / 98.6 / 98.8 / 99.7 / 99.4 / 98.9 / 99.3 / 98.7 / 99.0 / 99.5 / 96.9 %. The word differences in 2–14 haven't been looked at one by one; start with Hosea 14 and Hosea 3.
- **The account was topped up / reset on 27 Nov 2026** (0 of 40,000 used, renews 27 Dec). The ledger now has `renewDay` 27 and outside spend 0 for the period starting 2026-11-27.
- **Bible Cinema, Hosea (scripts v1 in `src/content/cinema/hosea.ts`; all 14 validate with 0 errors):** proposed voices `hosea@cinema` (Brian) and `support:israel` (Will) in `cast.ts`.
  - **Hosea 1 generated, rendered and verified, NOT published** (owner: "start from chapter 1 if I like it… apply to all of them"; job `hosea-cinema-hos1-2026-11`, cap 7,000). 2:41, −16.2 LUFS, peaks −1.9 dBTP; all render checks pass; transcript 296 words, 1 difference (99.7%), no directions heard; every name (Beeri, Diblaim, Jezreel, Lo-Ruhamah, Lo-Ammi, Jehu) heard correctly. **2,275 credits measured** (the ledger booked 2,570, counting music at its estimate). Render in `.data/cinema/HOS-1/v1/`.
  - **All 14 published (27 Nov 2026; owner: "Publish and make all" after hearing Hosea 1).** Job `hosea-cinema-2-14-2026-11`, cap 20,000, with a Gate 4 approval per episode in `approvals.json`; `PUBLISHED` in `hosea.ts` lists them. Every render passed all 8 checks (loudness −16 ±1, peaks ≤ −1.5 dBTP, no clipping, format, timing, mono, no long silence, no overlaps).
    - **Transcript match:** 2 99.7, 3 98.7, 4 99.6, 5 99.1, 6 99.5, 7 99.5, 8 99.4, 9 97.5, 10 98.9, 11 98.5, 12 99.4, 13 99.0, 14 97.9 %. No directions heard in any. The differences haven't been looked at one by one; start with 9 and 14.
    - **Cost, measured on the account:** 11,767 used in the period for all 14 episodes (Hosea 1 2,275, so 2–14 about 9,500). The ledger booked more, because it counts music at its estimate.
    - **Voices:** `hosea@cinema` (Brian) and `support:israel` (Will) are marked approved in `cast.ts`; Will was never auditioned on his own.
    - **Server cache:** `server/cinema.ts` keeps a "not found" for a published file for 5 minutes, so a just-published episode can show as unavailable for that long if it was looked up before publishing.
    - **Republishing a new version (fixed 27 Nov 2026):** the owner still heard the old Job 1 after "Publish v4", for two reasons.
      - **The browser:** the episode's address never changed and it is sent with `max-age=86400`, so the browser kept playing its cached copy of the last version. `CinemaPlayer` now asks for `episode.mp3?v=<version>`, from the manifest.
      - **The server:** it kept the `published.json` pointer for 5 minutes. It now re-reads it every 30 s (`cached(path, 30_000)`). That server change takes effect once `npm run dev` / `npm start` is restarted; the player change is live at once.
      - **Checked:** the Reader plays `episode.mp3?v=4` (3:21, with the steward and the eldest son in the cast).

**Job (started 27 Nov 2026; owner: "let's start from chapter one", both Scripture Audio and Bible Cinema).**
- **Scripture Audio, Job 1: recorded and published** (job `job-scripture-audio-2026-11`, cap 1,900, approval in `approvals.json`). It's written in `dramas.ts` (JOB-1) by `scratchpad job_dramas.py`, with the same narrator (George), opening and rules as Hosea, and 4 scene chips. `drama/JOB-1.*` in Storage: 3:59, 4 parts, 629 words.
  - **Transcript:** 98.3% match. The 11 differences are the transcriber's "[soft background music]" (3) and the numbers written as figures ("7,000" for "seven thousand", ×4 = 8); every word was heard as written.
  - **Cost, measured on the account:** 11,767 → 13,361, so **1,594 credits** (estimate 1,656), recorded in the ledger as outside spend.
  - **Small display bug:** `drama-make.ts` printed the length as "3:60", because it rounds the seconds separately. The file itself is 239.6 s.
- **Bible Cinema, Job 1: script v1 written (`src/content/cinema/job.ts`, "The LORD Gave"), 0 errors, NOT generated.**
  - **Owner's choices:** the narrator reads the LORD's words (no voice is cast as God, as for Hosea), and Satan has his own voice (`support:satan`, Callum, approved).
  - **Proposed voices:** Job = Frank (`job@cinema`) and the four messengers = Chris, Eric, Roger and Christopher, all voices already used in Daniel.
  - **Script:** every spoken line is Scripture word for word; the sounds (offering fire, raid, fire from the sky, windstorm, torn robe) and 4 music themes are staging.
  - **Free estimate:** 7,008 at observed rates (15,047 at published rates), planned length about 4:42. That was over the owner's first 5,000 cap, so it stopped and asked; the owner answered "Yes, cap 7,500" (job `job-cinema-job1-2026-11`, approval and ledger budget updated).
  - **Generated, rendered and verified, NOT published (27 Nov 2026).** Render in `.data/cinema/JOB-1/v1/`: 6:04, −16.3 LUFS, peaks −1.6 dBTP, and all 8 render checks pass. The transcript has 640 words and 9 differences (98.6%): the numbers written as figures (8) and "Chapter 1". No directions were heard, and Uz, Sabeans and Chaldeans came through as written.
  - **Cost:** 13,361 → 18,054 on the account, so **4,693 credits measured** for generation, plus about 101 for the transcript check. The ledger booked 5,156, counting music at its estimate.
  - **v1 published (27 Nov 2026, owner: "Publish Job 1")**, with a Gate 4 approval in `approvals.json`; the voices of Job and the messengers were marked approved. After publishing, the owner's dev server returned 404 for the MP3 for about 5 minutes: its first lookup came right after the upload, and `server/cinema.ts` keeps a "not found" that long. It then served the file (200, 11.7 MB).
  - **Disk:** each render keeps about 1.5 GB of WAV buses; 22 GB were free afterwards.
- **Owner's notes after listening to v1:** it was "almost there", but felt like reading the Bible.
  - **Keep:** the music, the sheep and the other beds ("really, really good").
  - **The LORD:** a really deep voice "with a tone", like John's description in Revelation.
  - **Pacing:** shorter gaps (for example after "For Job said,"), and each person should break in like a drama.
  - **More effects:** a few more, not everything.
  - **Pictures:** every character needs a picture.
- **v2 (27 Nov 2026), published after the owner heard it ("Publish v2")**, with a Gate 4 approval in `approvals.json`. `cinema/JOB-1/published.json` now points to v2 (8.3 MB), v1 stays in Storage, and the LORD's voice is marked approved in `cast.ts`. Render in `.data/cinema/JOB-1/v2/`: 4:33 (v1 was 6:04), −16.2 LUFS, peaks −1.6 dBTP, all 8 checks pass. The transcript has 588 words, 9 differences (98.5%; the numbers again), and no directions were heard.
  - **The LORD** (`the-lord@cinema`, Arthur, proposed) speaks his own words (1:7, 1:8, 1:12). Each line has `space: "heavenly"` (a new preset: 3.6 s tail) and `voiceFx: "divine"`, and a "many waters" swell (`job-presence`, Rev 1:15) sits under his first words. The validator flags `divine-speaker` as a reminder: every line he speaks is word for word with a reference.
  - **Lead-ins:** the "The LORD said to Satan" and "Satan answered" lead-ins and "For Job said," are gone, and the offering fire now plays under the words.
  - **Messengers:** messengers 2 and 3 break in over the end of the one before (`overlap: 0.5`, running steps arriving), with no "While he was still speaking" lead-in. The fourth keeps it, for the turn to the children.
  - **New effects:** Satan leaving (`job-depart`) and the camels being driven off (`job-camels`).
  - **Cost:** 7 new assets for 356 credits measured, plus 76 for the transcript check. Everything else was reused from the cache. The job stands at 5,613 of 7,500.
- **v3 (27 Nov 2026), published after the owner heard it ("Publish v3"; Gate 4 in `approvals.json`; `published.json` → v3, v1 and v2 kept in Storage)** (the owner after v2: "When start, there should be … a music effect background", and the lowered voice should be "like the original one, but really deep and loud"). Render in `.data/cinema/JOB-1/v3/`: 4:33, −16.3 LUFS, peaks −1.7 dBTP, all 8 checks pass, 98.5% match.
  - **Opening:** a new opening swell (`job-opening`, 8 s) plays from 0 s, and the estate theme now starts with the title (from 0.5 s) instead of after it.
  - **The LORD:** the lowered double is gone. `voiceFx: "divine"` is now a bass boost (+7 dB at 120 Hz), a little warmth at 300 Hz, −2 dB of treble and a gentle compressor. His lines get +4 dB, and the "heavenly" space is lighter (wet 0.18, tail 3.2 s).
  - **Measured:** his 1:8 line is −11.3 LUFS against Satan's −20.2 (v2 was −14.5 against −19.3).
  - **Cost:** 80 credits for the opening sound, plus 76 for the transcript check. The job stands at 5,769 of 7,500.
  - v3 replaced v2 as the live version.
- **v4 (27 Nov 2026), "a movie without picture": tried, published, then ROLLED BACK and DELETED.** After hearing it, the owner said "let's keep the previous one and let's delete this".
  - **v3 is live again:** `published.json` → v3, and the rollback is recorded in `approvals.json`.
  - **Code:** `job.ts` and `cast.ts` were restored from `.data/cinema/JOB-1/job.v3.ts` / `cast.v3.ts`, so the steward and eldest-son cast entries are gone.
  - **Deleted, with the owner's go-ahead:**
    - v4 in Storage (`cinema/JOB-1/v4/JOB-1.mp3` and `manifest.json`); the folder now holds v1, v2 and v3;
    - the local v4 render (0.85 GB).
  - **Kept:** the v4-only portraits `cast-job-steward` / `cast-eldest-son` were moved to `assets/replaced/people/` (originals still in `assets/generated/`), and their briefs were removed from `scripts/paint-missing.mjs`, so a full painter run won't repaint them.
  - **Also kept:** the generated v4 lines and sounds stay in the asset cache. The engine option for cutting an effect short (`seconds` on an sfx beat) and the player's `?v=` fix stay too.
  - **The style question is open:** the owner preferred v3 (narrated, with the LORD's own voice) for Job 1. Ask before using the no-narrator style for another episode.
  - What v4 was, for reference:
  - **No narration:** only the required notice is spoken by the narrator. The story is carried by the people in it, the sounds and the music:
    - **Job's steward** (`support:job-steward`, Bill, proposed) gives the count of the flocks (1:3), the news of the feast (1:4) and "the offerings are ready… one for each of your children" (1:5). These are paraphrases with their reasons.
    - **The eldest son** (`support:eldest-son`, Charlie, proposed) calls his sisters to the wine (1:13, 1:4).
    - **Sounds** carry the rest: the host gathering before the LORD (`job-assembly`), Satan arriving (`job-arrive`) and leaving, and the shaved head (`job-shave`).
    - 1:22 is left unsaid, so the episode ends on Job's own words.
  - **Engine:** an effect beat may now set `seconds` to be cut short with a 1.5 s fade (`timeline.ts`). Long effects play under the voices instead of between them. The first render without that was 4:34 and failed the "digital silence" check.
  - **Measured:** 3:21, −16.3 LUFS, all 8 checks pass, 406 words with 9 differences (97.8%: the numbers and "Chapter 1"), no directions heard. The two longest passages with no voice are 12 s (the gathering before the LORD) and 13 s (the robe and the shaving), both by design.
  - **Cost:** 332 credits for 4 lines and 3 sounds, plus 56 for the transcript check; the job stands at about 6,233 of 7,500.
  - **Portraits:** 2 xAI calls, `cast-job-steward` and `cast-eldest-son`.
- **New Job cover (27 Nov 2026, owner asked; 1 xAI call):** Job, as in his People portrait, kneels on the ash heap with his robe torn and his hands raised, before a golden whirlwind (Job 38:1). It also shows stars, an eagle, a wild horse, ruins and a broken pot; no figure is in the light. The old flat-style cover is in `assets/replaced/covers/JOB.webp` (and `thumb/`). `BookCover`'s `FOCUS` has `JOB: "62% 50%"`, so tall cards keep his raised hands. Checked in the Library at 1440 and 375.
- **New Daniel cover (28 Nov 2026, owner asked; 1 xAI call).**
  - **The old one:** it had a misspelled title painted in ("THE BOCK OF DANIEL") and showed the three friends in the furnace, not Daniel. It is kept in `assets/replaced/covers/DAN.webp` (and `thumb/`).
  - **The new one:** Daniel 6:10 at dusk in Babylon. The aged Daniel, as in his People portrait (grey hair and beard, cream tunic, deep blue mantle with gold border), kneels at an open window with his hands raised, while two officials watch from below. Behind are the blue glazed walls with golden lions, palms and a ziggurat. In the clouds are the visions of chapters 2 and 7: a winged lion, a bear, a leopard and the statue of gold, silver, bronze and iron, drawn fairly literally.
  - **Crop:** `FOCUS` has `DAN: "80% 50%"`, because at centre the tall card cut his face. Checked in the Library at 1440 and 375.
  - **Brief:** in `scripts/paint-missing.mjs`.
- **New Psalms cover (29 Nov 2026, owner: "new cover for pslams"; 1 xAI call).**
  - **The old one:** it didn't fit the house style: a modern concert harp, a blue modern shirt, cartoon musical notes and doves, and a David unlike his People portrait. It is kept in `assets/replaced/covers/PSA.webp` (and `thumb/`).
  - **The new one:** Psalm 23:1–2 and 19:1. The young shepherd David, as in his portrait, sits on a rock by still water playing a small hand-held lyre, with his sheep drinking. The sky turns from a starry night on the left to dawn over Jerusalem on the right. There is no lettering.
  - **Crop:** `FOCUS` has `PSA: "68% 50%"`. Checked in the Library at 1440 and 375.
  - **Brief:** in `scripts/paint-missing.mjs`.
- **New 1 Samuel cover (29 Nov 2026, owner: "Can we generate a new book cover for this?"; 1 xAI call).**
  - **The old one:** it had "1 SAMUEL" painted in, so the title showed twice, and it showed only the boy Samuel's call. It is kept in `assets/replaced/covers/1SA.webp` (and `thumb/`).
  - **The new one:** 1 Samuel 16:13 at golden hour above Bethlehem. The aged Samuel, as in his People portrait, pours oil from a ram's horn over the kneeling young David (as in his portrait, with a sling and a lyre), while Jesse and the brothers watch. Far behind, on a dark ridge, Saul stands alone with his spear. There is no lettering.
  - **Crop:** `FOCUS` has `"1SA": "70% 50%"`, so tall cards keep David, the oil and Samuel's face. Checked in the Library at 1440 and 375.
  - **Brief:** in `scripts/paint-missing.mjs`.
- **Engine additions (used by Job 1 v2):** a beat can set `space` (its own preset instead of the scene's) and `voiceFx: "divine"`. Both are remix-only, so they cost no credits. Since v3, "divine" is a bass boost, warmth and compression (see v3 above); in v2 it was a lower, time-corrected double.
- **All of Job (owner, 27 Nov 2026: "create for all of the chapters"; choices: "Audio for Job 2–17" this month, Cinema speeches "Like Job 1 v3").**
  - **Scripture Audio, Job 2–42: written in `dramas.ts`** (JOB-2 … JOB-42) by `scratchpad job_dramas_all.py` from the WEB text, with the same narrator, opening and rules as Job 1. Each chapter has its own title and blurb, 1–4 scene chips and short start-of-verse directions. `tests/dramas.test.ts` checks every verse word for word.
    - **Job 2–17 recorded and published (28 Nov 2026; job `job-scripture-audio-2026-11-b`, cap 17,000, in `approvals.json`)** by `scratchpad record-job.ps1`, one chapter at a time, reading the account before each. They are in `drama/JOB-n.*`, from 1:44 (Job 17) to 3:40 (Job 15).
      - **Cost, measured on the account:** 19,131 → 33,561, so **about 14,430 credits** (estimates ~15,800). The log's own end reading said 33,151, but the balance updates late.
      - **Ledger:** `generate.ts` re-measures outside spend from the account at the start of every paid Cinema run (used − charged), so a manual entry is overwritten. Here it was set the same way afterwards: 33,561 − 19,535 charged = 14,026 for the 2026-11-27 period.
      - **Transcripts:** 98.1–99.6% match. Most differences are the transcriber's "[soft background music]". The others in Job 4, 5, 7 and 14 are spelling only ("whoever", "daytime", "anymore", "passed" for "past"); every word was spoken as written.
      - **Account afterwards:** 33,561 of 40,000 used, 6,439 left (4,439 above the floor), renews 27 Dec.
    - **Job 18–42 are NOT recorded:** about 26,700 credits at the Job 1 rate, after the 27 Dec renewal (and the one after). Ask for a cap first.
  - **Bible Cinema, Job 2–42: scripts v1 in `src/content/cinema/job-chapters.ts` (status `draft`), written by `scratchpad job_cinema_all.py`; all 41 validate with 0 errors. NOT generated.**
    - **Style:** as in Job 1 v3. The narrator frames and says who answers; each speaker speaks Scripture word for word, shortened to the key verses; the LORD has his own voice (`G`: heavenly space, divine treatment, +4 dB) in chapters 2, 38–42; music and a few sounds. Job 1 still lives in `job.ts` (v3, published); its `JOB_SOUNDS` are shared.
    - **Speakers** (all proposed in `cast.ts`):
      - Job's wife = Lily (`jobs-wife@cinema`, uses her People portrait);
      - Eliphaz = Bill;
      - Bildad = Roger;
      - Zophar = Adam;
      - Elihu = Liam.

      No two speakers share a voice in the same episode. Portraits are `cast-eliphaz`, `cast-bildad`, `cast-zophar` and `cast-elihu` (4 xAI calls).
    - **New sounds** (made once, shared):
      - beds: `job-ashes`, `job-night`, `job-storm`, `job-whirlwind`, `job-sea`;
      - effects: `job-potsherd`, `job-weep`, `job-thunder`, `job-horse`, `job-eagle`, `job-leviathan`, `job-celebration`;
      - music: `mus-job-debate`, `mus-job-hope`, `mus-job-whirlwind`, `mus-job-restoration`.
    - **Lengthened (28 Nov 2026, owner: "Make the Cinema episodes longer, 3–5 minutes or more"):** Job 3–41 now carry **every verse** of the chapter (the `full chapters` part of `job_cinema_all.py`). Job 2 and 42 were already complete.
      - **Split:** each speech is cut into chunks of 1–3 verses (at most about 420 characters). A new chunk starts wherever the Scripture Audio has a direction, and that direction is used. "Then X answered" verses go to the narrator; 31:40 and 32:6 are split between narrator and speaker.
      - **Pacing:** a 3 s music lead after the notice, 0.8 s between a speaker's chunks, and 2.5 s at the end of each scene. The scenes, music and sounds are as before.
      - **Planned lengths:** 2:13–4:19 for most (Job 31 4:19, Job 38 4:05). Renders have run 14–29% longer than planned, so expect about 2:40–5:20, typically around 3:20.
      - **Still short:** the chapters that are short in Scripture stay short — Job 25 (6 verses, 0:43 planned), 26 (1:33), 17 (1:48), 35 (1:49) and 23 (1:53).
    - **Free estimates (observed rates, every verse):** about 38,500 for voices, 1,900 for transcript checks and about 4,300 for the new sounds and music, so about 44,700 for all 41 (each episode's own estimate counts the shared sounds again). Job 1 cost about two-thirds of its estimate, so expect about 32,000–38,000.
    - **Job 2 "Skin for Skin": PUBLISHED (28 Nov 2026; owner: "Yes, cap 2,000" after asking why Job had no Cinema yet, then "Publish Job 2" after hearing it).** Job `job-cinema-job2-2026-11`; the Gate 3 and Gate 4 approvals and the ledger budget are recorded. `STATUS` in the generator marks it `published`, `cinema/JOB-2/v1/` is in Storage (4.6 MB), and Job's wife's voice (Lily) is marked approved.
      - **Render** in `.data/cinema/JOB-2/v1/`: 2:30 (13 verses, every one), −16.0 LUFS, peaks −1.8 dBTP, all 8 checks pass.
      - **Transcript:** 354 words, 1 difference (99.7%), no directions heard. Eliphaz the Temanite, Bildad the Shuhite and Zophar the Naamathite were heard correctly.
      - **Cost:** 33,561 → 34,574 on the account, so **1,013 credits** (17 new assets, the Job 1 music and sounds reused), plus 42 for the check.
      - **Next:** Job 3–42 after the 27 Dec renewal, once the owner gives a cap.
    - **Not done yet:** Job 3–42 are not approved for generation.
- **The Big Picture for Daniel (28 Nov 2026, owner: "let's create the big picture for the book of Daniel"): script written, NOT generated.**
  - **Script:** `src/content/cinema/daniel-trailer.ts` ("Daniel in Babylon", id `DAN-0`, 5 scenes, planned 2:35), in the Job trailer v3 style. It opens with "The book of Daniel." and the trailer voice introduces each part: the fall of Jerusalem, "There is a God in heaven who reveals secrets", the furnace ("But if not…", "four men loose"), MENE MENE TEKEL UPHARSIN, the lions' den, the son of man, and "the wise will shine". The notice is small print at the end. Validates with 0 errors.
  - **Shared sounds:** the trailer boom and riser are now in `trailer-sounds.ts`, with the same prompts, so they stay cached.
  - **Why it isn't made:** Daniel's voice lines, sounds and music were generated on the ORIGINAL computer, and `.data/cinema/assets` is git-ignored, so none of them are in this computer's cache (checked by cache key). Here the trailer would cost roughly 4,000–5,000 credits, music ~2,900 of it; only ~1,500 were left above the floor until 27 Dec.
  - **Copying the original computer's `.data/cinema/assets`** (merge, don't overwrite) would make every Daniel line, sound and theme free. Only the trailer voice's lines and four new short character lines would be paid, about 300–500 credits plus the check.
  - **Tab visibility:** `trailerFor()` now returns only a *published* trailer, so a book shows "The Big Picture" only once its trailer is live. Daniel shows no third tab yet.
  - **Made anyway on this computer (owner: "Is there a way you can create a new one?", then "Yes, cap 1,600"; job `dan-trailer-2026-11`).**
    - **Reused:** the Job trailer's music (whirlwind, calamity, court, worship), the boom and riser, the `job-court` bed and "Listen now…".
    - **New:** 4 Daniel effects (horns, fire, hand-writing, lions) and 21 short voice lines, each character line a short word-for-word punch.
    - **Render** in `.data/cinema/DAN-0/v1/`: 2:25, −16.2 LUFS, peaks −1.9 dBTP, all 8 checks pass. **727 credits measured** (36,696 → 37,423). The account had moved 36,496 → 36,696 before the run, about 200 spent elsewhere, probably listening on the dev server.
    - **Transcript check refused by the account floor:** reserved at list price (~800), it would take the period to 38,221 of 38,000 usable; its real cost is about 45. Run it after the 27 Dec renewal, or publish on the owner's listening.
    - **PUBLISHED (owner: "Publish now", on their listening, without the check).** Gate 4 recorded; `cinema/DAN-0/v1/` (4.4 MB) is in Storage. Every Daniel chapter shows The Big Picture (checked on Daniel 6: 2:25, 5 scenes); Hosea still shows two tabs. Run the transcript check after the 27 Dec renewal.
- **Daniel trailer v2 "Faith Before Kings" (28 Nov 2026): script written to the owner's revised brief, NOT generated.** The full production document, for approval, is `docs/trailers/daniel-faith-before-kings-v2.md`: improvements, Scripture verification, cast, mix, itemized cost, planned timeline, music plan, the reusable format, and how to switch back.
  - **The collection standard for every trailer** (owner's second brief, which overrides the first brief's "title only at the end"):
    - **Opening:** `sig-bc-open`, then "The book of [Book].", a pause, then the book's own hook.
    - **Closing:** the name again, the title, the book's closing statement, "Experience the story. Discover the Word.", then `sig-bc-close`.
    - **No spoken notice:** the player shows a permanent label instead. `CinemaPlayer` labels trailers "The Big Picture · A dramatized introduction inspired by Scripture" and adds "Experience [Book] in Scripture Audio and Bible Cinema."; `validate.ts` no longer asks a `kind: "trailer"` episode for a spoken notice.
    - **Shared assets:** both signatures are in `trailer-sounds.ts`, made once for every book.
  - **v2:** `src/content/cinema/daniel-trailer.ts` is now `version: 2` (v1 still live: `published.json` → v1).
    - **Structure:** 8 scenes (Loss → Mystery → Courage → Judgment → Danger → Hope → Eternity, then the title). Per-line `space` follows location changes.
    - **Music:** one new Daniel motif score, `mus-dan-motif` (90 s), at the exile and the climax (`skip: 62`); three Job cues colour the middle.
    - **Sounds:** local recipes (wind, steps, steps-away, cloth, room-tone, shutter) where they fit. Validates with 0 errors; planned 2:10.
    - **Scripture checked against the WEB:** "Tell me the dream" (2:9) and "Fall down and worship" (3:5) are exact excerpts, not dramatized as the brief assumed. 3:24 uses the WEB's "three men bound into the middle of the fire". "But if not… we will not serve your gods" is a shortened quotation (`scripture-paraphrase`).
  - **Cost of the new assets:** about 3,050–3,250 credits, broken down as follows:
    - 19 voice lines: ~405;
    - 6 effects: ~300;
    - 6 backgrounds: ~900;
    - the motif: ~1,200–1,350;
    - the two signatures: ~200–240;
    - the check: ~45.

    That's about 1,050 less if the original computer's assets are copied, because the Daniel backgrounds and effects reuse the original prompts. Only 577 are above the floor until 27 Dec, so production is after the renewal. The cap should be about 4,000, because the check is reserved at list price.
  - **Keeping v1:** if the owner keeps v1, restore `.data/cinema/DAN-0/daniel-trailer.v1.ts` over the script; nothing else changes.
  - **v2 PUBLISHED (28 Nov 2026, owner: "Publish v2" after listening).** Gate 4 recorded; `published.json` → v2 (4.4 MB), and v1 stays in Storage. Checked: the dev server serves the v2 render byte for byte.
    - **The standard:** its opening, closing (with "Listen now…"), signature, tagline and production quality are now the standard for every Big Picture trailer (the owner's approval brief). Don't start other books without the owner asking.
  - **How v2 was made (28 Nov 2026; production approval with a 4,000 cap; job `dan-trailer-v2-2026-11`).** Delivery document: `docs/trailers/daniel-faith-before-kings-v2-delivery.md`, with the actual timeline, measurements, transcript, cost and limitations.
    - **Render** in `.data/cinema/DAN-0/v2/`: 2:22, −16.3 LUFS, peaks −1.8 dBTP, all 8 checks pass. The transcript has 222 words and 0 differences.
    - **Final refinements:** one signature `sig-bc` (16 s; first 6 s open, last 10 s close, used as music beds with `skip`), the tagline recorded once, the dream as two moments (Arioch's footsteps, 2:25), the decree line, and "The dead awakened" (12:2).
    - **Cost: 3,095 real.** 271 were spent on a FREE ElevenLabs account at 15:37 UTC (lines 1.4/1.6/1.8, marching, doors); then music was refused with 402, because the free plan has no music API. After the owner fixed the plan, the account read Starter, 0 of 40,000, renewing 28 Dec. Then 2,784 for 28 assets, plus 40 for the check.
    - **Ledger:**
      - **The new allowance:** the ledger gained `periodStart`, the exact moment a mid-month allowance begins, with a test in `tests/cinema.test.ts`. It is set to 2026-11-28T15:39:51Z with `periodLimit` 40,000.
      - **Music cost:** the two music entries were settled to their measured 1,325 (they had been booked at the 1,590 estimate).
    - **Ending update (owner after listening: "I love the ending… add this every time in the ending, like before"):** the closing now has "Listen now… in Scripture Audio and Bible Cinema." (the cached v1 recording) before the tagline, as part of EVERY trailer's standard closing. The closing signature bed now ends with its ring (`tail: 3.4`), because its fade had made 6 s of digital silence. 2:25, all 8 checks pass; transcript 230 words, 100% (41 credits); total 3,136.
    - **Open:** the five free-plan assets may carry the free plan's usage terms; remaking them on the paid account would cost about 270. The motif's and the signature's cue points can be retuned by remix if the owner hears a mismatch.
- **Scripture Audio on Fish Audio, 1 Samuel 1–10: recorded and PUBLISHED (29 Nov 2026; owner: "use my Fish audio… one person reading… use the free version", then "add them inside the Scripture Audio").**
  - **Voice:** chosen by the owner from three Fish samples of Psalm 23:1–4. They were picked for measured pace (2.7 words a second, the same as George's Job 1 at 2.6), evenness and the narration tags. Fish voice "Bible Story Teller", `7131193661114896bb7ca2ec3d0e3e03`, older, deep and calm. The other two were "calm storyteller male" (`e686ae64…`) and "Documentary" (`c3958f08…`). Samples are in `.data/voice-samples/`.
  - **Recorder:** `scripts/drama-make.ts` accepts `engine: "fish"` on a chapter in `dramas.ts`. Each verse is one Fish request (`buildTts` from `server/voice.ts`, the free model `s2.1-pro-free`), cached in `.data/drama-parts/f-*.mp3`. Before recording it checks the Fish free allowance (`/wallet/self/package`) against the bytes of text. `--local` keeps a chapter off Storage; `--check` adds the ElevenLabs transcript check (paid, off by default for Fish). The opening sound is the shared, cached one, so a Fish chapter costs no ElevenLabs credits.
  - **The free model costs nothing:** the package balance stayed at 6,881 of 8,000 (unchanged since 15 Nov) after all ten chapters. Check Fish's usage terms for the free model before using it widely.
  - **Chapters:** `1SA-1`…`1SA-10` in `dramas.ts`, written by `scratchpad sam1_dramas.py`: plain verses with no [directions] (Fish would read them aloud), and the scene chips follow the Bible Cinema scenes. They pass `tests/dramas.test.ts` word for word.
  - **Lengths:** 4:23 / 6:08 / 3:12 / 4:07 / 2:19 / 4:09 / 2:58 / 3:04 / 5:24 / 4:50, all at about −16.4 LUFS. In Storage as `drama/1SA-n.*`. Checked in the Reader on 1 Samuel 3: "Speak, LORD · 3:11 · 3 parts · read by Bible Story Teller".
  - **Not checked:** no transcript check was run (it is paid on ElevenLabs, about 80 credits a chapter).
- **Bible Cinema, 1 Samuel (29 Nov 2026; owner: "create the Bible Cinema for 1 Samuel"): chapter 1 made first, as with Hebrews. NOT published.**
  - **Generator:** `scratchpad cinema_gen.py`, generalised from the Hebrews one: `python cinema_gen.py 1sa` writes `src/content/cinema/samuel1-cinema.ts` (`SAMUEL1_EPISODES`; the export for 1 Samuel 1 is `S1SA_1`, because an identifier can't start with a digit). Every verse is word for word. George narrates, and each person speaks their own quoted words, so a narrative chapter plays as a drama. It opens on the title and the notice in a full voice.
  - **1 Samuel 1 "Asked of the LORD":**
    - **Voices:** Hannah (`hannah@trailer`, Bella), Elkanah (`elkanah@cinema`, Chris, proposed) and Eli (`eli@cinema`, Bill, proposed).
    - **Sound:** the music (`mus-rut-motif`, `mus-1sa-motif`, `mus-luk-motif`) and effects (`job-weep`, `hos-baby-cry`) are cached.
    - **Measured:** 4:51, all 8 render checks pass, transcript 98.9%. Every word was spoken; the differences are "1 Samuel" and "anymore".
    - **Cost:** 1,569 credits plus 81 for the check (job `samuel1-cinema-sam1-2026-11`, cap 5,000).
  - **Published (29 Nov 2026, owner: "Publish and continue").**
  - **1 Samuel 2–10: generated, rendered and verified, NOT published (29 Nov 2026).** Job `samuel1-cinema-2-10-2026-11`, cap 17,000, with Gates 1 and 3 in `approvals.json`.
    - **Generator:** a verse can now have several speakers in order (`quotes={v: [(who, tag), …]}`), and a quotation inside a quotation stays with its speaker. 17 new voices are proposed in `cast.ts`, for example Saul = Harry, the man of God = Christopher and Phinehas' wife = Sarah. Samuel is `samuel@young` in chapters 1–3 and `samuel@old` from chapter 7.
    - **Measured:** all 8 render checks pass for every chapter. Lengths: 2 6:28, 3 3:39, 4 4:36, 5 2:47, 6 4:19, 7 3:28, 8 3:27, 9 5:51, 10 5:30.
    - **Transcripts:** word by word (`scratchpad ep_diff.py`), every verse was spoken. The differences are numbers as figures, "1 Samuel", and the transcriber's spellings of names (Ashtoreth, Beth Car, Shalisha).
    - **Listen for:** in chapter 2 the transcript hears "exalts" where the text says "exults" (in the title and in 2:1). The two words sound alike, so it may be the transcriber.
    - **Cost:** 14,152 credits measured on the account (18,211 → 32,363), transcript checks included. The first run stopped during chapter 5's check and left a "reserved" entry, which was removed before resuming.
  - **Wrong voices in 1 Samuel 2, 6 and 10 (owner heard Hannah reading Eli's sons): fixed and republished as v2 (29 Nov 2026).**
    - **The cause:** WEB poetry and long speeches open each new stanza or paragraph with another “ and close only the last one. The generator counted those as quotations inside a quotation, so the speech never ended. In chapter 2 Hannah kept speaking from 2:11 to the end; in chapter 6 the Philistine priests did from 6:10; in chapter 10 Samuel did from 10:9.
    - **The fix:** `cinema_gen.py` treats a “ inside an open quotation as the same speech continuing (the WEB nests inner quotations with ‘…’), and the next ” ends it. Before and after, every line's speaker was compared (`scratchpad speaker_diff.js`): only chapters 2, 6 and 10 changed. The fix was also checked in each render's manifest (speaker per segment).
    - **Re-recorded:** only the lines whose speaker changed (job `samuel1-cinema-fix-2026-11`; cap 5,000, raised to 6,500 for the check). 3,788 credits for 57 lines; the rest came from the cache. The chapters carry `version=2` in the generator.
    - **Checks:** chapters 6 and 10 are word for word (full transcripts). For chapter 2, the full check was blocked by the guard's list-price hold (2,152 for 6½ min, past the floor), so only its 21 new lines were transcribed: 799 words, 0 differences, 73 credits. All 8 render checks pass for all three.
    - **Published:** v2 for each, with Gate 4 in `approvals.json`. The account then read 36,224 of 40,000 (3,776 left; floor 2,000).
  - **The Daniel style for 1 Samuel (29 Nov 2026; owner: "like Daniel… sometimes add some perspective view POV… we have to fix just a little bit on the first Samuel").**
    - **What Daniel 1 does differently:** people break in without "X said," before them, and there are short in-character moments: paraphrases of narrated action (Ashpenaz inspecting the youths) and reactions (Azariah's "Abednego…"), each marked `scripture-paraphrase` or `dramatized` with a reason.
    - **The generator:** a chapter with `dramatic=True` drops the trailing speech tag before a speaker (`strip_tag`: "Hannah answered," → nothing, "She vowed a vow, and said," → "She vowed a vow,"). What remains is still word for word. `pov=[(after verse, who, cls, text, ref, why)]` inserts short lines in character. Every verse is still read.
    - **1 Samuel 1 v2:** five moments — Elkanah giving the portions (1:4–5), Peninnah's taunt (1:6, dramatized; new voice `support:peninnah`, Laura, proposed), Eli muttering at Hannah's silent lips (1:12–13), Elkanah's "Samuel…" (1:20), and Hannah's "This is the house of the LORD, my son" (1:24). Job `samuel1-cinema-pov-2026-11`. 4:56, all 8 render checks pass, transcript 98.9% (every word spoken), 589 credits plus 90 for the check. **NOT published:** v1 is still live.
    - **More sound (owner after hearing it: "95% of it… we want to have a lot of sound effect at the back… that's why we name it Bible Cinema").** The generator now has three more options:
      - an effect can play **under** a line: a 6th tuple item, the offset in seconds, uses the engine's `at`; a 7th item picks whose line it plays under;
      - a scene can have several backgrounds, each starting and ending at a verse (`(sound, gain, from, to)`);
      - new sounds are defined in the generated file (`NEW`).

      1 Samuel 1 v2 now has, by verse:
      - **1:1–4:** the village of Ramah;
      - **1:3:** the walk uphill to Shiloh (`sam-journey`);
      - **1:4–5:** the feast (`sam-feast`) and the altar fire under Elkanah's portions;
      - **1:6–7:** Peninnah's laugh (`sam-laugh`), then Hannah's weeping, longer and louder;
      - **1:9–18:** the tabernacle court (`sam-shiloh`), with Hannah's weeping under her vow (`sam-pray-weep`) and Eli's seat creaking (`sam-seat`);
      - **1:19:** dawn (`sam-dawn`);
      - **1:20:** the newborn's cry;
      - **1:24–25:** the bulls on the road (`sam-bulls`) and the altar fire.

      Measured: 5:02, all 8 render checks pass, transcript 98.9% (every word spoken). The 8 new sounds cost 660 credits and the check 92; the job stands at about 1,430 of 3,500 (cap raised from 3,000 for the check's list-price hold).
    - **1 Samuel 2–10 in the same style, and all ten in Daniel's balance — PUBLISHED (29 Nov 2026; owner: "Yes, publish and continue for the rest of them", then "do that and publish them when done").**
      - **Plans:** `scratchpad sam1_cinema_plus.py` (loaded by `cinema_gen.py`) gives each chapter its in-character lines, effects under the lines, place beds and 16 new sounds (`sam-meat`, `sam-night-temple`, `sam-run-bare`, `sam-city-cry`, `sam-fall`, `sam-dagon`, `sam-plague`, `sam-cart`, `sam-water`, `sam-thunder`, `sam-stone`, `sam-well`, `sam-oil`, `sam-prophets`, `sam-lots`, `sam-crowd-shout`).
      - **Generator fixes:** a speech tag between two quotes of the same speaker keeps them as two lines (each exact); "X and said," keeps "X"; an effect is placed under the line whose verses contain its verse. The offsets were set from where the verse falls in the line.
      - **Daniel's balance (owner: "in Daniel… the background is… mostly the environment"):** measured on Daniel 1–12, places sit at about −21 dB in 43 of 45 scenes, and music starts partway through most scenes. 1 Samuel had places at −26.5 and music from the first word in 34 of 35 scenes. `balance: "daniel"` (`daniel_balance()` in `cinema_gen.py`) now gives every scene its place at −21 (later ones −22) and music at −18 from the scene's second line (scene 1 keeps its opening music). Three scenes got better places: Ichabod's birth `hos-house`, Beth Shemesh `loc-kt-wind`, Saul's anointing `hos-village`. Measured on the buses afterwards: places about −42 LUFS integrated, music about −37.5.
      - **Checks:** all 8 render checks pass for all ten. Every line kept its speaker apart from the new in-character lines. Every verse was spoken; the differences are numbers, spellings of names, and the possible "exalts" for "exults" in chapter 2.
      - **Cost:** 5,661 credits for 2–10 (lines, new sounds and checks; job `samuel1-cinema-pov-2-10-2026-11`, cap 9,000). The rebalance was a free remix.
      - **Live versions:** 1 v3, 2 v3, 3 v2, 4 v2, 5 v2, 6 v3, 7 v2, 8 v2, 9 v2, 10 v3.
      - **Disk:** remixing ten chapters at once filled drive C: (each leaves about 1 GB of WAV buses). Remix one at a time and delete each chapter's WAVs before the next.
    - **Account upgraded (29 Nov 2026):** it read 0 of 124,776, renewing 29 Dec. The ledger's `periodStart` was moved to 14:13 UTC, with `periodLimit` 124,776.
  - **Eli's portrait (29 Nov 2026, owner: "Eli the priest don't have profile image crate one for him"; 1 xAI call):** `cast-eli`, very old and heavy, with dimming eyes, sitting on his seat by the tabernacle doorpost at Shiloh (1 Sam 1:9, 3:2, 4:15–18). It is linked from `eli@cinema` (`portrait`). The brief is in `scripts/paint-missing.mjs`. The other 17 speakers were painted the same day (owner: "Yes paint the 17 speakers"; `cast-elkanah` … `cast-worthless`), plus `cast-peninnah` for the new Peninnah line (18 xAI calls). All are linked through `portrait` in `cast.ts`; every 1 Samuel speaker now has a picture (checked: 42 speaker slots).
  - **The whole book:** 31 chapters. Chapters 11–31 are not written yet and need about 40,000 credits, so they wait for the 29 Dec renewal.
- **Bible Cinema, book after book until the credit runs out (29 Nov 2026; owner: "Okay, keep building the Bible cinema for each Bible until we run out of credit.").**
  - **The tools now live in `.data/cinema/tools/`** (git-ignored; this computer only). The scratchpad copies (`cinema_gen.py`, the 1 Samuel plans, the batch scripts) were cleared with the old session's temp folder, so they were rebuilt from the generated episodes:
    - `gen.py <book>` writes `src/content/cinema/<file>.ts` from `plan_<book>.py` (`plan_2sa.py`, `plan_1ki.py`); a second argument writes elsewhere (for comparing). Same output shape as 1 Samuel: title line in a full voice, every verse word for word, no speech tags before a speaker (`strip_tag`), narration chunks of at most 420 characters, the LORD with the divine treatment, places at −21/−22 and music at −18 from a scene's second line. A plan lists, per verse, the speaker of every quotation that opens there; `whole` gives a verse to one speaker; `retag` changes a long speech's direction.
    - **Quotation marks:** a “ inside an open speech reopens it (WEB stanzas) unless a ‘ is open inside it, where it is a third-level quotation (WEB nests “ ‘ “ ’ ”); a ’ followed by a letter is an apostrophe. This reads Obadiah's speech (1 Kings 18:9–14) and Nathan's message (2 Samuel 7:5–16) as one speech each. Checked: 2 Samuel came out with the same words and speakers as with the old rule.
    - `quotes.py <BOOK> a b` lists every quotation that opens in each verse, for writing a plan. `check.mts <ids>` lists each word difference between script and transcript, and narration beats that still hold a quotation mark. `dump.mts`, `sounds.mts` print episodes and the sound pool.
    - `approve.mjs <job> <cap> "<owner's words>" <ids>` records Gates 1 and 3 and the job budget; `--publish` records Gate 4. `batch.ps1 -Job <job> -Ids <ids>` generates, renders, verifies and prints the checks one episode at a time, deletes the working WAVs, and stops the whole batch if the guard refuses for lack of credit. It never publishes.
  - **Publishing (owner, 29 Nov 2026, "Okay" to "Publish each chapter once it's recorded and checked?"):** each chapter is published once its render checks pass and `check.mts` shows every verse spoken; Gate 4 is recorded per episode with `approve.mjs --publish`. `live.mts <ids>` reads which version is live in Storage (the `bible-dev-local` server has storage off and always answers "not available").
  - **1 Samuel 11–31: all recorded, verified and PUBLISHED (v1, 29 Nov 2026)** (job `samuel1-cinema-11-31-2026-11`): all 8 render checks pass for every chapter; `check.mts` shows every verse spoken, with only numbers as figures, spellings of names and soundalikes ("hear"/"here", "for"/"or" in 16:11). 11–24 cost 32,607 credits and 25–31 9,355. 27 new voices (David = Liam, Jonathan = Eric, Goliath = Adam, Michal = Matilda…), proposed.
  - **2 Samuel 1–24: written** (`samuel2-cinema.ts`, `SAMUEL2_EPISODES`; 33 new voices in `cast.ts`, proposed; 11 new sounds `s2-*`), all 24 validate with 0 errors. Job `samuel2-cinema-2026-11`, cap 70,000. 2 Samuel 1 recorded first as a test of the rebuilt pipeline: 4:07, all 8 checks pass, 1,541 credits; its 95.5% transcript match is verse 1:18, which is in parentheses (the checker skips parentheses, but it was spoken).
  - **2 Samuel 2–24: recorded, verified and PUBLISHED (v1, 29 Nov 2026).** All 8 render checks pass for every chapter (2:24–7:53 long); `check.mts` shows every verse spoken (the long "extra" phrases are verses in parentheses; the rest are name spellings, numbers and soundalikes such as "councils"). 2–24 cost 46,241 credits; with 2 Samuel 1, the book cost 47,782. The account then read 97,138 of 124,776 used.
  - **1 Kings 1–22: written** (`kings1-cinema.ts`, `KINGS1_EPISODES`; 37 new voices in `cast.ts`, proposed; 6 new sounds `k1-*`), all 22 validate with 0 errors. Job `kings1-cinema-2026-11`, cap 25,000 (all that is left above the floor).
    - **1 Kings 1–7: recorded, verified and PUBLISHED (v1, 29 Nov 2026).** All 8 render checks pass (3:18–8:45); `check.mts` shows every verse spoken (name spellings joined as one word, numbers, compounds). 22,519 credits for 1–7.
    - **The credit ran out during 1 Kings 8:** the guard stopped it at 122,779 of 122,776 usable. The lines made for chapter 8 are in the cache, so a rerun pays only for the rest. The account then read 119,746 of 124,776 used (5,030 left, floor 2,000), renewing 29 Dec.
    - **Next, after the 29 Dec renewal:** `& .data\cinema\tools\batch.ps1 -Job kings1-cinema-2026-11 -Ids 1KI-8,…,1KI-22`, after raising the job's cap (`approve.mjs` again with a new cap, or edit `budgets` in the ledger); then `check.mts` and publish. Then 2 Kings needs a plan (`plan_2ki.py`).
  - **Every Cinema speaker has a picture (29 Nov 2026, owner: "we do have a character who doesn't have an image"; 77 xAI calls, 77 of 77 succeeded).** `.data/cinema/tools/noface.mts` lists every speaker slot whose voice has no `portrait`/`personId` or whose file is missing; it found 78 voices across 1 Samuel 11–31, 2 Samuel and 1 Kings. 77 new cast portraits were painted (`cast-jabesh-men` … `cast-zedekiah-prophet`, briefs in `scripts/paint-missing.mjs`, originals in `assets/generated/`), and Solomon's "first woman" uses the existing `cast-true-mother`. All are linked through `portrait` in `cast.ts`; `noface.mts` now reports 0 of 665 slots without a picture. They were looked over on contact sheets: no lettering. Checked in the Reader on 2 Samuel 24 (Araunah, David, Gad, Joab). Run `noface.mts` after casting a new book.
- **Scripture Audio on Fish Audio, 1 Samuel 11–31 and 2 Samuel 8, 10, 23, 24 (29 Nov 2026; owner: "for first Samuel and second Samuel, let's generate scriptural audio… fish audio").** The entries for 1 Samuel 11–31 are written by `.data/cinema/tools/fish_dramas.mts <BOOK> a b` from the WEB text, with the Cinema episodes' titles, synopses and scenes as the chips; `tests/dramas.test.ts` passes word for word. 2 Samuel's other 20 chapters were already in Storage (`drama-live.mts <BOOK> a b` lists which are). Recorded one by one by `.data/cinema/tools/fish-batch.ps1 -Ids …` (log in `.data/cinema/tools/tmp/fish.log`); each chapter is published as it finishes. Free model, no ElevenLabs credits; no transcript check. **All 25 recorded and PUBLISHED (29 Nov 2026)**, so 1 Samuel 1–31 and 2 Samuel 1–24 all have Scripture Audio (checked: every chapter's `/api/drama/<id>.json` answers 200; 1 Samuel 20 plays 7:14 "read by Bible Story Teller"). 2 Samuel 8 and 10 first failed on empty cached verse files from an earlier failed run; `drama-make.ts` now refuses to cache an empty Fish response.
- **Bible Cinema, Genesis (30 Nov 2026; owner: "go to Genesis. I want you to create the Bible Cinema with the rest of credit that we have. then push it").** `plan_gen.py` → `src/content/cinema/genesis-cinema.ts` (`GENESIS_EPISODES`). Genesis 1 keeps "God said," (`dramatic=False`), because that refrain is the chapter. A quotation listed with role `None` stays in the narration (God naming "day", "night", "sky": new in `gen.py`). The LORD has the divine treatment; Adam is `adam@cinema` (Charlie, proposed, his People portrait). Almost all music and sounds are reused from the cache (Genesis, Job, Hosea and other trailers). Job `genesis-cinema-2026-11`.
  - **Genesis 1 "In the Beginning": PUBLISHED (v1).** 5:11, all 8 render checks pass, 1,767 credits. Transcript 745 words, 1 difference ("one" heard as "1"), no directions heard, 96 credits.
  - **The transcript check in pieces:** the guard reserves a check at list price (5.5 a second, about 1,700 for 5 minutes), more than was left, though it really costs about 0.3 a second. `.data/cinema/tools/verify-chunks.mts <id> <job>` sends it in pieces of about 80 s through the same guard and writes the same `transcript.json`. Use it near the end of a month.
  - **More credit (30 Nov 2026, owner: "i add more cridit"):** the account read 0 of 40,000, renewing 30 Dec; the ledger's `periodStart` was moved to 05:26 UTC, `periodLimit` 40,000, `renewDay` 30. Job cap raised to 48,000 (the account floor is the real stop).
  - **Genesis 1–25 recorded; chapters 2–25 written from `plan_gen.py`** (every verse word for word; from chapter 3 Daniel style, without speech tags). New voices, all proposed: Eve (Sarah), Noah (Daniel), Sarah (Lily), Hagar (Laura), Rebekah (Matilda), Laban (Harry), Esau (Adam), Lot (Eric), Abimelech (Roger), Melchizedek (Christopher), the angel of the LORD (Brian), Abraham's servant (Christopher), and others; Abraham, Isaac and Jacob reuse their trailer voices (Bill, Will, Chris). 12 cast portraits painted (xAI: `cast-lamech-cain`, `cast-babel-builders`, `cast-melchizedek`, `cast-king-sodom`, `cast-angel-lord`, `cast-lot`, `cast-sodom-men`, `cast-lot-daughters`, `cast-abimelech-gerar`, `cast-hittites`, `cast-ephron`, `cast-abraham-servant`); every Genesis speaker has a picture.
  - **Dense sound (owner after hearing Genesis 6–7: "it's missing a lot of sound effects… That's why we call it cinematic Bible… including man, livestock, creeping"; then "when he built his ark, we want to have sound effect"; then "I can't hear most of the sound effect").**
    - **Many effects:** `FX` at the end of `plan_gen.py` adds 3–6 effects per scene, following what the narration tells (animals and creeping things boarding, the fountains bursting, people pounding on the shut hull and crying to be let in — staging, no words — the ship lifting, cries fading under the water, Babel's confused languages, fire and sulfur on Sodom, the ram in the thicket, Rebekah's bracelets…). 34 new `gen-*` sounds. Genesis 6 has a 12 s ark-building sequence of its own before 6:22 (`gen-ark-build`).
    - **Placed where the verse is spoken:** an effect's offset can be `"auto"` / `"auto+1.5"` in a plan; `gen.py` works out where that verse starts inside a merged line at the narrator's pace (`CPS = 14` characters a second).
    - **Loud enough to hear:** measured on Genesis 7 v3, effects sat 10–17 LU under the narrator and places about 18 LU under, so the owner heard almost none of them. `FX_BOOST, FX_DISTANCE, ENV_BOOST = 8, "near", 7` in the plan (new in `gen.py`; a chapter may override with `fx_boost` / `env_boost`).
    - **…without covering words: effects dip while someone speaks.** At those levels the flood, the ship lifting and the cries rose up to 4 LU above the voice. The engine now has an opt-in effects dip: `mix.duckSfx` on an episode (`types.ts`, `run.ts`, `mix.ts`; default 0, so other books are unchanged). Genesis uses `MIX_EXTRA = {"duckSfx": 8, "duckEnvironment": 9}`: effects sit about 8–14 LU under the voice while it speaks and play at full level in the pauses (the 12 s ark-building sequence, the fountains bursting).
    - **`masking.py <ids>` (free):** for every spoken line, how close effects + places + music come to the voice (momentary loudness from the stems, while the voice sounds, 10th percentile). It flags lines within 3 LU. Lines under about 2 s give noisy flags; measure those integrated over the line instead. **The transcript check can't see masking: it transcribes the voice-only track (`dialogue-only.mp3`).** Run `masking.py` after every mix change.
    - **`check-window.mts <id> <job> <verses>` (paid, a few credits):** transcribes only the lines holding those verses, from the full mix, and lists unheard words and what was heard.
    - **A spoken direction:** Rebekah's "[sure]" (24:58) was read aloud ("Sure, I will go"); re-recorded as "[calm, decided]". `run.ts verify` only flags direction words longer than 4 letters; scan transcripts for short ones (sure, firm, calm, warm) too.
    - **Live versions (30 Nov 2026), all with the dip:** 1–5 and 8–10 v3, 6–7 v5, 11–25 v2. Every chapter's voice track passed the transcript check (in pieces, `verify-chunks.mts`; `PIECE_SECONDS=30` when little credit is left), and `masking.py` shows every line clear.
    - **Credit:** the account read 37,828 of 40,000 (2,172 left, floor 2,000), renewing 30 Dec. Genesis 26–50 are not written yet.
  - **`remix-verify.ps1 -Job … -Ids …` (`.data/cinema/tools/`):** re-render (free) and re-check in pieces for episodes whose assets are all cached, after a mix change. Never publishes.
  - **Ledger fix, done properly:** the ledger over-counted twice (2,878 credits in the 29 Nov period, 4,183 in this one): after a run `generate.ts` compared the account's before/after, but the balance updates late, so a run booked the previous run's spending again as "reconcile". The reconcile entries were voided (copies of the old ledger in `.data/cinema/ledger.before-reconcile-fix*.json`), and `generate.ts` now books a difference only when the account shows more than the ledger's whole period. Concurrent paid runs are safe from that now.
- **Bible Cinema, Hebrews 1 "God Has Spoken" (29 Nov 2026; owner: "exactly like Daniel… when it starts, it doesn't have to whisper the title… generate the first chapter"): script v1 written, NOT generated.**
  - **Script:** `src/content/cinema/hebrews.ts` (`HEB-1`, status `draft`). All 14 verses word for word; George narrates as in Daniel, and the Father's words to the Son (1:5–13) are the LORD's voice with the Job treatment (`G`: heavenly space, divine, +4 dB). It validates with 0 errors; planned 2:23 in 5 scenes.
  - **The opening (owner's notes after hearing v1):** George reads the title and the notice like Daniel, but in a full voice, not whispered: `[warm, inviting] God Has Spoken. A dramatized adaptation, inspired by Hebrews chapter one.` (the first try, "Hebrews, chapter one. God Has Spoken." with the notice only on screen, was replaced, and that temporary `notice: "label"` option was removed again). Use this for new chapters. The Daniel episodes still whisper their notice; changing them means re-recording each opening line.
  - **No "scrubbing" at the start:** the owner heard a scrubbing sound right after the opening. That was the scroll-and-pen effect (`1ch-scroll`) under 1:1, so it was removed, along with the room tone (`loc-kt-room`, a filtered-noise recipe) in scene 1. Now the opening is only the music and George. Avoid noise-like beds and the scroll effect at the start of an episode.
  - **Sounds:** all reused from the cache: the trailers' `mus-heb-motif` and `mus-rev-motif`, `isa-seraphim` and `job-presence`.
  - **Cost:** about 810 credits real (20 new lines and the transcript check). The guard reserves about 2,500 up front, though, so it needs that much above the floor.
  - **Generated, rendered and verified, NOT published (29 Nov 2026).** The owner topped up ("i add more credites"); the account then read 0 of 40,000, renewing 29 Dec, and the ledger's `periodStart` and `renewDay` (29) were moved to match. The job is `hebrews-cinema-heb1-2026-11`, cap 3,000, with Gates 1 and 3 in `approvals.json`.
    - **Render** in `.data/cinema/HEB-1/v1/`: 2:40, −16 LUFS, peaks −1.9 dBTP, all 8 checks pass.
    - **Transcript:** 342 words, 1 difference (99.7%, "Chapter 1"), no directions heard. It opens on "Hebrews, chapter one. God has spoken." in a full voice.
    - **Cost:** 770 credits for 20 lines, plus 44 for the check, measured on the account. All music and sounds came from the cache. The new opening line cost 36 more, plus 45 for its check (job 895 of 3,000).
    - **Now:** 2:41 (160.9 s), all 8 checks pass. The transcript opens "God Has Spoken, a dramatized adaptation inspired by Hebrews chapter 1." (347 words, 99.7%).
    - **Published (29 Nov 2026, owner: "Publish and continue").**
  - **Hebrews 2–13: written, generated, rendered, verified and PUBLISHED (29 Nov 2026; owner: "Publish them").** Gate 4 for each is in `approvals.json`; `cinema/HEB-n/v1/` is in Storage (4.0–11.9 MB). With Hebrews 1, the whole book has Bible Cinema.
    - **Script:** `src/content/cinema/hebrews-chapters.ts` (`HEBREWS_MORE_EPISODES`), generated by `scratchpad hebrews_cinema.py` from the WEB text, with every verse word for word. George narrates. Quoted words in the listed verses go to the LORD (the Psalms and Prophets that Hebrews quotes), to Jesus (`jesus@trailer`: 2:12–13, 10:5–9) or to Moses (9:20, 12:21), split at the quotation marks, so "says the Lord" stays with the narrator. Each chapter opens on its title and the notice in a full voice; the music and effects all come from the cache.
    - **Generator fixes worth remembering:**
      - join a verse's poetry pieces with a space;
      - don't put a space after `’`, because it is also the apostrophe;
      - don't start a line with a stray comma.
    - **Job `hebrews-cinema-2-13-2026-11`**, cap 20,000, with Gates 1 and 3 in `approvals.json`. **15,608 credits measured** for all 12, transcript checks included.
    - **Measured:** all 8 render checks pass for every chapter. Lengths: 2 3:00, 3 2:32, 4 2:51, 5 2:11, 6 2:56, 7 4:11, 8 2:35, 9 4:35, 10 5:14, 11 6:29, 12 4:41, 13 3:27.
    - **Transcripts:** word by word (`scratchpad heb_diff.py`), every word was spoken. The only differences are compound spellings ("lampstand", "showbread", "underfoot", "seashore", "sheepskins", "goatskins") and numbers. The checker's own score for Hebrews 7 (88.1%) comes from the parentheses in 7:11–21, not from missing words.
- **The Big Picture is OFF on `master` (owner, 28 Nov 2026: the release has Scripture Audio and Bible Cinema only).** `BIG_PICTURE = false` in `src/content/cinema/index.ts` makes `trailerFor()` return nothing, so the Reader shows two listen tabs. The feature lives on the branch **`big-picture`**, where the switch is `true` and the e2e Joshua 2 check expects three modes. To release it, merge `big-picture` into `master`. The trailer scripts, cast and portraits stay on both branches, and the audio stays in Storage.
- **The Big Picture for every book (28 Nov 2026; owner: "create for all of the books… start from Genesis… use as much as you can with the credit that we have", then "continue for the rest of them", "Publish them all when they finish").** 62 book trailers exist; **60 are published** (every Old Testament book, Matthew to Philemon, James, 1 Peter, 1 John), with a Gate 4 approval each in `approvals.json`.
  - **Held back (made, not published):**
    - **Hebrews:** its 11:1 line had the bare direction `[clear]`, and the voice cleared its throat (the transcript shows "[clears throat]").
    - **Revelation:** the transcript hears "Amen. Amen." where the script has one "Amen!" (22:20). Not listened to; it may be the voice or the reverb.
  - **Live with a flaw:** Romans (6:23, bare `[clear]`) also has a throat-clear in the published v1. Re-record it with a new direction (about 30 credits) and republish as v2. **Never use `[clear]` alone as a direction**; with another word ("gentle, clear") it was fine.
  - **Not made:** 2 Peter, Jude, 2 John and 3 John (scripts written and validated in `letters3-trailers.ts`). The account reached its floor (37,957 of 40,000 used on 28 Nov); make them after the 28 Dec renewal, together with the Romans, Hebrews and Revelation fixes.
  - **The kit:** `src/content/cinema/trailer-kit.ts`:
    - `opening()` (signature, "The book of X.", the hook) and `closing()` (name, title, statement, "Listen now…", tagline, closing signature);
    - the beat helpers: `V` trailer voice ("dramatized"), `L` character, `G` the LORD, `S` effect, `hush`;
    - `motif(id, seconds, book, arc)`: each book has its own motif (60 s for the long books, 45 or 30 s for short letters) in 15 s parts that scenes enter with `skip`;
    - `KIT_LOCAL`: free local wind, insects, room and steps beds.
  - **The files:** one per book from `genesis-trailer.ts` to `lamentations-trailer.ts`, `ezekiel-`, `hosea-trailer.ts`, then grouped files `minor1-trailers.ts` (Joel–Jonah), `minor2-trailers.ts` (Micah–Malachi), `gospels-trailers.ts` (the Gospels and Acts), `letters1-` (Romans–Colossians), `letters2-` (1 Thessalonians–Hebrews) and `letters3-trailers.ts` (James–Revelation). Ids are `<BOOK>-0`. Later books reuse earlier books' effects by filtering their `sounds` (`2sa-dance`, `1ki-fire`, `2ki-burning`, `jos-battle`, `jon-storm`, `1ch-scroll`, `isa-seraphim`), which come from the cache for free.
  - **Scene refs must be one range** ("EZK 18-36"); the validator rejects "EZK 18; EZK 36". A line marked word for word must be one unbroken stretch of the WEB: a "says the LORD" in the middle breaks it, so split the line.
  - **Measured:** every render passes all 8 checks; lengths about 0:45–2:26; transcripts 97.7–100% (numbers written as figures, "First" for "1", spelling). Transcripts caught spoken or changed words three times, all fixed: "sure" spoken (2 Chronicles), "were" for "are" (Jonah 4:2), a dropped "and" (Haggai 2:4).
  - **Voices — River is not male:** ElevenLabs labels "River" (`SAz9…`) **neutral**, and it sounds female. It was first given to Jesus and six other men; the owner heard it. Jesus is now **Eric**, Stephen moved to Will, Aaron, old Samuel, Ezra and Micah are Bill, and Hilkiah and the mourner are Bill Adams. The 11 published trailers affected were re-recorded line by line and republished as **v2** (NUM, 1SA, 2KI, EZR, LAM, MIC, MAT, MRK, LUK, JHN, ACT). Check a voice's gender with the free `GET /v1/voices` before casting.
  - **Cast pictures:** Jesus uses `x-jesus` and Paul links to his People page. 24 other trailer characters were linked to existing portraits (`personId` or `portrait`), and 31 new cast portraits were painted (xAI, owner: "Yes, paint them"; briefs `cast-serpent` … `cast-hebrews-author` and `cast-caleb` in `scripts/paint-missing.mjs`). Every trailer speaker now has a picture (checked: 179 speaker slots).
  - **e2e:** the Joshua 2 Reader check now expects three listen modes (Scripture Audio, Bible Cinema, The Big Picture).
  - **All trailer voices are `proposed`** in `cast.ts` until the owner approves them. No two speakers share a voice within an episode.
  - **Cost:** about 68,200 credits for the 64 trailer jobs (`trailer-<id>-2026-11`), across two allowances. The account was reset on 28 Nov about 19:49 UTC; the ledger's `periodStart` is set to that moment (owner: "We already have a lot of credits, you can go and check").
  - **Ledger over-counting:** music is booked at its list price, and two runs at once double-count the account readings, so the ledger can think a period is spent when it isn't. `scratchpad settle-period.js` lowered this period's music entries until the ledger matched the account (33,095). Run one paid batch at a time.
  - **Disk:** each render keeps about 0.4 GB of WAV buses. Drive C: filled up during Isaiah, so with the owner's OK every new trailer's working WAVs are deleted after it is verified (MP3s, scripts, reports and transcripts kept; `remix` rebuilds them for free).
  - **Engine fix:** the ledger's save now retries a rename that Windows refuses for a moment (EPERM/EBUSY/EACCES, up to 20 × 250 ms; `scripts/cinema/ledger.ts`). Before that, two runs stopped halfway and left a "reserved" entry behind.
- **The Big Picture: a book trailer (28 Nov 2026, owner's idea, "just a try", Job only).**
  - **What it is:** a third listen tab in the Reader, after Scripture Audio and Bible Cinema, on every chapter of a book that has a trailer. It plays a short cinematic recap of the whole book through the Cinema player (`kind: "trailer"` on the episode; `trailerFor(book)` in `cinema/index.ts`, and `episodeFor` skips trailers).
  - **The tab:** `ListenModes.tsx`. With three tabs, phones (≤ 560 px) show short labels "Scripture · Cinema · Big Picture", with the full names kept as aria-labels; at ≤ 360 px the icons hide. Checked at 320, 375, 768 and 1440 with no overflow. Books without a trailer keep their two tabs; a remembered "trailer" choice shows Scripture Audio there.
  - **Job's trailer** (`src/content/cinema/job-trailer.ts`, id `JOB-0`): "The Trial of Job", in 5 scenes — Uz; the challenge in heaven; one day of ruin and Job's worship; his cry, the three friends' answers and "my Redeemer lives"; the whirlwind and "now my eye sees you".
    - **The words:** all Scripture word for word, except 4 short narrator lines (`V`, "dramatized" with reasons). Five lines are identical to Job 1–2 lines and came from the cache.
    - **Job `job-trailer-2026-11`, cap 2,000.** Generated and rendered: 2:34, −16.2 LUFS, peaks −1.6 dBTP, all 8 checks pass. **1,427 credits measured** (34,574 → 36,001; the ledger booked 1,535, counting the whirlwind music at its estimate).
    - **Transcript check:** at first refused, because the guard reserves it at list price (~850) and with the ledger's 1,535 it would pass the 2,000 cap. The owner raised the cap to 2,500 ("Yes, cap 2,500"). Result: 301 words, **0 differences (100%)**, no directions heard, 43 credits.
    - **v1 not published:** after listening, the owner said it was "basically same as the Bible cinema … Someone is not introducing us."
    - **v2, a real trailer (28 Nov 2026; owner: "Yes, record v2" within the same 2,500 cap):**
      - **Voice:** a trailer voice introduces the story (`narrator:trailer` = Brian, slowed, proposed), in 11 short lines of its own (`V`, "dramatized", each naming the passage it sums up).
      - **Sound:** new `trailer-boom` and `trailer-riser` sounds between moments, and the music up front (duck 5 dB).
      - **Characters:** they cut in with one short Scripture line each, word for word. "Have you considered my servant, Job?", "The LORD gave, and the LORD has taken away" and "Let the Almighty answer me!" are new; the others came from the cache.
      - **Render:** 2:03, −16.2 LUFS, peaks −1.7 dBTP, all 8 checks pass.
      - **Cost:** 359 credits. Both versions together came to 1,829 measured on the account (34,574 → 36,403).
      - **Transcript check:** first refused (reserved at list price for the whole 2:03, ~676, which took the job to 2,613 of 2,500). The owner raised the cap to 2,700. Result: 173 words, **0 differences (100%)**, no directions heard, 34 credits.
      - **v3 (28 Nov 2026):** the owner loved v2, ending included, but said its start still sounded like Bible Cinema (a whispered notice).
        - **Change:** v3 opens with the trailer voice saying "The book of Job." over a boom (that line was already recorded for the ending, so it came from the cache). The required notice moved to the very end as a soft "small print" line, `4.8`.
        - **Measured:** 2:01, all 8 checks pass, 173 words with 0 differences, 59 credits (job at about 2,030 of 2,700).
        - **PUBLISHED (owner: "Publish v3"):** Gate 4 recorded, and `published.json` points to v3 (v1–v2 stay in Storage; v1 was never published).
      - **v2 PUBLISHED (owner: "Publish v2").** Gate 4 is in `approvals.json`; `cinema/JOB-0/v2/` (3.8 MB) is in Storage, with `published.json` pointing to v2. The trailer voice is marked approved, and `job-trailer.ts` has status `published`.
- **Cast portraits (6 xAI calls, the owner asked):** `cast-the-lord` (light breaking through cloud above the shining council, no person), `cast-satan` (hooded, cold, not monstrous) and `cast-job-messenger-1…4`, each with his own disaster behind him. The third holds what looks more like a sheaf of grain than a camel rope. Job uses his People portrait. Briefs are in `scripts/paint-missing.mjs`.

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

**Since 27 Nov 2026** the second computer has a small `.data/cinema/`: `approvals.json` holds only the Huddle sound job, and `ledger.json` holds only its 9 entries (710 credits) plus the account's earlier spend of 18,933 as outside spend. **Don't overwrite it when copying the original computer's ledger and approvals over; merge the entries.**

**Disk space (27 Nov 2026):** drive C: was full (60 MB free, 931 GB used), which caused ENOSPC write errors. The agent only removed its own temporary test data: the headless Edge test profile `%TEMP%\edge-e2e` and old scratch screenshots. That brought it to about 1.7 GB. The local Supabase stack's Docker disk (`docker_data.vhdx`, 24 GB) and each test run's Edge profile (about 0.7 GB) use space quickly, so free space before the next test round. What fills the rest of the disk wasn't looked into; that's for the owner.

**Dev-server caution:** on `npm run dev`, a request from localhost *without* a sign-in token counts as the owner (`admit()` in `server/runtime.ts`) **only when `DEV_OWNER=1` is set** (F23; otherwise the paid routes answer `dev_owner_off`). That means `POST /api/voice` can make new paid ElevenLabs clips outside the Cinema guard. A signed-in guest gets `account_required` instead. When testing in a browser, block `POST /api/voice` and `/api/plan-image`, or play only clips that return `cached: true`.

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

  **Book cover in the circle (27 Nov 2026, owner's request):** once a chapter has been opened, the pill's circle shows that book's cover (`/covers/thumb/<BOOK>.webp`, all 66 exist) with a thin pink ring (`.badge.has-cover`). It stays the pink "Bi" circle until then. The two letters stay underneath as the fallback if a picture can't load.
  - **Phones (owner asked, 27 Nov 2026):** at 420 px or less the circle shows only when it has a cover (28 px, the pill's left padding 5 px). Measured at 320–480: nothing overflows. The cost is the label: at 390 "Daniel 3" still shows in full but "Revelation 1" shows as "Revela…", and at 320 only the cover shows (the button's aria-label still names the passage).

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
- **New covers for Amos, Zechariah and Malachi (27 Nov 2026, owner asked in chat; 3 xAI calls).** The old ones were object-only 3D renders (a plumb bob, a lampstand between olive trees, a crucible) that didn't match the house style. The old files were moved, not deleted, to `assets/replaced/covers/` (git-ignored, this computer only). Each prophet matches his People portrait (`x-author-amos`, `-zechariah`, `-malachi`).
  - **Amos:** the shepherd of Tekoa on a hilltop holds up a plumb line over Samaria, with sheep, a basket of sycamore figs and a river rushing down the valley (Amos 7:7–8, 5:24).
  - **Zechariah:** at night among myrtles, the young prophet looks up at a golden lampstand between two olive trees while builders work on the temple by torchlight (Zech 4).
  - **Malachi:** at sunrise in the temple courts, Malachi with a scroll beside a refiner over a crucible of silver; the sun's rays spread like wings and calves leap from the stall (Mal 3:2–3, 4:2). The winged sun sits right behind his shoulders, so at a glance it can read as wings on him.
- **New cover for Hosea (27 Nov 2026, owner asked in chat; 1 xAI call).** The old one had "THE BOOK OF HOSEA" painted into it, so the title showed twice; it was moved to `assets/replaced/covers/HOS.webp` (and `thumb/`). The new one is Hosea 3:1–3: in a Samaria market at golden hour, Hosea hands a trader the bag of silver (with barley) and reaches out to Gomer, who is just beginning to look up. Both match their People portraits. They stand right of centre, so `BookCover`'s `FOCUS` has `HOS: "76% 50%"`; at centre the tall Library card cut Gomer out. Original in `assets/generated/covers-HOS.jpg`. Checked on the Library page at 1440 and 375: the image loads, it crops to Hosea and Gomer, and nothing overflows.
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
  - **Running the local stack again** (on 27 Nov 2026 the old scratch setup had been cleared with Temp and was rebuilt this way; Docker kept the old database volume, so `supabase start` said "Starting database from backup"):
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
    - **Huddle home** (redesigned on the owner's request, 26 Nov 2026): the dark hero shows **one featured quiz** (title, blurb, question count, seconds each, number of books, and the first question in serif italic). The **Host this quiz** button sits bottom-left. A styled `Select` labelled "Choose a quiz" sits **bottom-right** (`.hd-choose`), with groups "Made by the Study Guide" and "Ready-made". **✦ Make one with AI…** is pinned to the bottom of the list (sticky, so it shows even when the list scrolls) and opens the Study Guide.
    - **Host lobby** (redesigned the same day, `.hd-lobby`): it shows **no join link**. The quiz cover and title ("Tonight's quiz") are on the left. On the right: a white card with the code as six digit tiles and **Copy code**; a **Players** panel with a count and a face per player (an initial on a house colour; on hover, a corner × removes them); and a full-width **Start with N players**. Below 900 px it stacks into one column. `.hd-page > .hd-stage { flex: none }` lets the stage grow with a long player list instead of the content spilling out.
    - **Second round (owner's feedback, 26 Nov 2026):**
      - **Dropdown:** the chooser is one glass card (same look as the featured quiz card), with "Choose a quiz" inside it. Its list is dark glass (`.select-pop.hd-choose-pop`).
      - **Cover:** follows the quiz's book. `quizCover()` in `quizzes.ts` picks the book most questions come from, so a Guide quiz on Ruth shows the Ruth cover; `create_quiz` now saves it too.
      - **Lobby code card:** dark glass like the Players panel, with dark digit tiles.
      - **Players' faces:** each player gets a People portrait (`/people/thumb/<name>.webp`, zoomed on the head): their own if their name is one ("Ruth"), otherwise one chosen from their id, so it's the same everywhere. Faces appear in the lobby, leaderboard, podium and the phone's top bar.
      - **Question screen (`.hd-mid`):** the question on top; in the middle a big timer ring, the passage card (its book cover with the reference) and a big answer count; below it, taller lettered A–D tiles (pink, charcoal, deep rose, grey; not Kahoot's shapes or colours).
      - **Timer:** a question **runs to the end of its time even when everyone has answered** (owner's choice, like Kahoot); "Show the answer" still skips.
      - **Reveal:** a bar chart (`Chart`, `.hd-chart`), one bar per option in its tile's colour with the count on top, and the right one ringed in white with a check.
      - **Sounds** (`src/lib/huddleSound.ts`): a lobby loop, a countdown loop, ticks in the last 5 seconds, time-up, reveal, leaderboard and podium on the host, and correct/wrong on phones, with a Sound on/off button (remembered). Only names listed in `src/content/huddle-sounds.json` play; it is `[]` until the sounds are made, so the game is silent and never requests a missing file.
      - **The sounds are made (27 Nov 2026, owner approved in chat).** `public/sounds/huddle/*.mp3`, listed in `src/content/huddle-sounds.json`. Job `huddle-sfx-2026-11`, cap 2,840. **It cost 710 credits**, measured on the account (18,933 → 19,643 of 40,000; renews 26 Dec).
        - The first run stopped once when the free balance read got a 429 after the 8th sound. The script now retries that read and measures the run as a whole (the balance updates late, so per-sound readings are wrong).
        - Measured with FFmpeg (never listened to): durations exactly as asked. Loudness: lobby −31, countdown −29, tick −28, timeup −30, reveal −14.6, correct −13.4, wrong −23.9, board −17.4, podium −12 LUFS. The loops have no silent stretch (50 ms or more below −50 dB).
        - Playback volumes in `huddleSound.ts` even this out without re-encoding (re-encoding would add MP3 padding to the loops).
        - Checked in a game: the host played lobby → countdown → 5 ticks → time-up → reveal → leaderboard → podium. A skipped question plays no ticks or gong.
        - Commands: `npm run huddle:sounds -- plan` (free), `-- status` (free), `-- make` (paid; through `scripts/cinema/eleven.ts`, needs `CINEMA_ALLOW_PAID=1` and the approval). It never remakes a file that exists.
      - **Host tools (27 Nov 2026, owner's request):** the owner left a game by going to another page, came back to nothing, and then couldn't host ("already hosting 3 games", since games only end on their own after 6 idle hours).
        - **Your running games:** the Huddle home now starts with a charcoal strip, "You're hosting a game", listing each game you host that hasn't ended (`myHostedGames()` in `huddle.ts`, read through the host's own row-level access; no migration). Each row shows where it is ("In the lobby", "Question 2 of 7") and its code, with **Resume** and **End**. The "3 games" message now points to that list.
        - **End game** is on every host screen (lobby, question, reveal, leaderboard). Once players have joined, the first tap turns it pink ("End for everyone?") for 4 seconds and the second tap ends it.
        - **Full screen** is on every host screen, the podium included. It puts `.hd-page` into the browser's full screen (Esc or "Exit full screen" leaves it), and ending a game leaves full screen first.
        - **Checked** on the local stack (`host-tools` run, 16 checks): the running game is listed after leaving, Resume opens the same lobby, End from the list removes it, End game asks once with a player in the game and then ends it on the player's phone too, full screen on and off. Huddle e2e 23/23 and security 45/45 still pass.
      - **Join card and faces (27 Nov 2026, owner's request):**
        - **Card:** at 901 px and up the "Got a code?" card fills the panel beside the hero, top to bottom (no dotted margin), with Join at the bottom. At 1440 both are 560 tall. At 1024 the hero itself is 578 tall because of its quiz card (that was already so), and the card matches it.
        - **Your face:** below the name, a row of round portrait faces: **Auto** (the default; the app picks as before), 12 faces and "+30", which shows all 42. They scroll inside the same two rows, with the scrollbar hidden and a fade, so the card doesn't grow. The pick is remembered on the device (`bible-study.huddle.face`).
        - **Database:** `supabase/migrations/20261201000000_huddle_avatar.sql` adds `huddle_players.avatar` (a portrait id, checked by pattern) and gives `huddle_join` an optional third argument, `p_avatar`. Called with two arguments it behaves exactly as before. Rollback: `supabase/rollback/20261201000000_huddle_avatar.down.sql`. **Applied to production on 27 Nov 2026 with the owner's approval** (`npm run db:migrate`; the other seven were already applied). Checked read-only afterwards: one `huddle_join(text, text, text)`, the nullable `avatar` column, guests may call it and signed-out visitors may not, and the API answers a signed-out visitor with 42501 (refused), not PGRST202, so it sees the new join. Before that it was tested on a local stack, once the owner had freed disk space:
          - Applied on top of the seven applied migrations: one `huddle_join(text, text, text)`; guests may call it, signed-out visitors may not.
          - `HUDDLE_AVATAR=1 node scripts/huddle-test.mjs …`: 45 of 45, including 4 face checks (a bad id is refused, a pick is saved, the host sees it, joining again on Auto clears it). The two-argument joins in the same test still work.
          - `HUDDLE_AVATAR=1 node scripts/huddle-e2e.mjs …`: 23 of 23 in three browsers. Ann picks Esther and the host's lobby shows Esther; Ben on Auto gets one picked for him. Without `HUDDLE_AVATAR` both scripts skip the face steps.
          - Rollback: the two-argument join, no column, the same permissions; the 41 original checks pass again. A join with a face then fails with PGRST202, which is what the app's fallback checks for.
        - **Fallback (kept in case of a rollback):** the players list is read with `select("*")`, so it works with or without the column. Joining with a picked face falls back to a normal join when the database answers PGRST202, and the player sees "Picking a face isn't switched on yet, so one was picked for you." Auto never sends a face.
        - **Checked** on the cloud-off server at 1440, 1024, 768 and 390: nothing spills, with or without all 42 faces showing; no console errors.
        - **Ring fix (same day):** the pink ring around the picked face (and Auto) sits outside the circle and was clipped on the left and top; the picker has 5 px of room around it now (measured: the Auto ring is inside the box).
      - **Third round (27 Nov 2026):** the dropdown list opens 10 px above the chooser card, at exactly its width. `Select` gained an optional `gap` prop (default 6, unchanged elsewhere). The group names have no background, so there's no grey band. The lobby's code card uses the featured card's dark glass, `rgba(0,0,0,.42)` with blur, with a pink "Game code" label.
    - The reveal shows counts with the right tile ringed; then the leaderboard, and a podium at the end.
    - Phones get big tiles (letter above the words), Locked in, Correct with +points, Not this time with the answer and its passage, and the final place.
    - The Practice tabs scroll sideways on phones. State classes are `hd-s-*`, because the app already has a global `.reveal` style.
  - **Tested on a local Supabase stack:**
    - `node scripts/huddle-test.mjs <api> <publishable> <secret>`: 41 security and scoring checks with four guests.
    - `node scripts/huddle-e2e.mjs <app> <api> <publishable> <secret>`: a whole game in three browsers, a host at 1440 and two phones at 390; 22 checks (including the quiz dropdown, no link in the lobby, faces, the timer running on after everyone answers, and the reveal chart).
    - `tests/huddle.test.ts`: 5 unit tests.
- **Huddle on a TV (29 Nov 2026, owner: hosting on a phone is too small; "host it on the TV"; design chosen: "TV reads the game").** The TV shows the big stage and the host's phone becomes the remote.
  - **Pairing:** on the TV's browser open `<host>/tv` (e.g. `192.168.40.29:5173/tv`; a route outside the app's frame, `TvPage` in `Huddle.tsx`). It shows a 4-letter code (consonants only). In a game the host taps **Show on TV** (`TvButton`) and types it. "Press OK to turn the sound on" on the TV gives the browser the click it needs to play sounds.
  - **Casting (owner: "most TVs don't have a web browser… I have a Chromecast"):** where the browser allows it (Chrome or Edge on a secure page: https, or `localhost` on the computer itself), the dialog shows **Cast to a TV**. That uses the Presentation API (`startCast`/`stopCast` in `Huddle.tsx`): the browser lists the Cast devices on the Wi-Fi, draws `/tv?cast=1` and sends it to the TV. The cast page sends its code back over the connection every 2 s until it is paired (`castReceiver()` in `TvPage`), so nobody types anything. **Show it here instead** also stops casting. Elsewhere, for example a phone on `http://192.168.40.29:5173`, the dialog explains instead how to cast a computer's `/tv` tab, or mirror a spare phone or tablet (Google Home → Cast my screen, AirPlay). Tested with the Presentation API stood in for (no Cast device in the test browser). **Not tried on a real Chromecast.** A phone can't see the Chromecast on plain http, and iPhone Safari can't cast to Chromecast at all.
  - **Casting straight from an Android phone (owner: "Yes, set it up", 30 Nov 2026):**
    - **Code:** Google Cast in `src/lib/cast.ts`. The sender is Google's `cast_sender.js`, loaded only when the dialog opens. The receiver is `/tv?receiver=1` with Google's `cast_receiver_framework.js` (never self-hosted, per Google's terms), `disableIdleTimeout`, and the code sent on channel `urn:x-cast:app.biblestudy.huddle`. It's on when `VITE_CAST_APP_ID` is set, and the Presentation API stays as the fallback.
    - **https for phones:** `npm run dev:https` (vite mode `https` + `@vitejs/plugin-basic-ssl` 2.3.0, a self-signed certificate on port 5443 on the Wi-Fi). Checked: past the certificate warning the page is a secure context, so **Cast to a TV** shows. Over plain http with an app ID set, the dialog points to the https address; on an iPhone it says iPhone can't cast to a Chromecast.
    - **Waiting on the owner:** the Cast console registration ($5, Custom Receiver URL `http://192.168.40.29:5173/tv?receiver=1`, the Chromecast as a test device, then `VITE_CAST_APP_ID` in `.env.local`). Steps in README → Huddle on the TV.
    - **Tests:** `HUDDLE_CAST_APP=1` with the test app running with `VITE_CAST_APP_ID=TESTAPP1` runs the Google Cast path in `huddle-e2e.mjs` with Google's scripts stood in for (53 checks; 52 on the Presentation path). Not tried on a real Chromecast.
  - **Database:** `supabase/migrations/20261203000000_huddle_screens.sql`, **applied to production on 29 Nov 2026 with the owner's approval** ("then apply to the db"; `npm run db:migrate`). Checked read-only afterwards: recorded, RLS on, the 3 policies, the 6 functions executable by `authenticated` only, `huddle_screens` in Realtime, and a signed-out visitor refused (401 / 42501). Rollback `supabase/rollback/20261203000000_huddle_screens.down.sql`. Table `huddle_screens` (the TV's guest account, code, game, host, cover); `huddle_screen_open` / `_pair` / `_follow` (Play again keeps the TV) / `_unpair` / `_answered` (a count only). A paired TV may read the game row and the players, as a player can: never `huddle_questions` or `huddle_answers`, and it can't advance, answer or join. Unpaired codes last 30 min (the TV renews at 25); only an unpaired screen, or one already showing this host's game, can be paired.
  - **Client:** `useMyScreen`, `useGameScreens`, `useGame(id, screen)` in `huddle.ts`. The old host screen is now `Stage` (with `ctl` = the host's buttons; without = the TV), `HostView` (timer, auto-close at 0, sounds via `useStageSounds`) and `Remote` (phone: code and players, question + timer + count, the revealed answer, top 3, Play again on the TV, **Show it here instead**, End game; keeps the screen awake with the Wake Lock API). The host's screen checks every 5 s whether a TV shows the game, so any device signed in to the host's account becomes the remote. If the table is missing (rolled back), it stops asking after the first answer.
  - **Styles:** `.hd-tv*` sized from `--u` (1% of a 16:9 height) in `huddle.css`; `.hd-rm-*` for the remote; `.hd-pair*` for the dialog.
  - **Tested on the local stack:** `HUDDLE_SCREENS=1 node scripts/huddle-test.mjs …` 75 of 75 with `HUDDLE_AVATAR=1` (30 TV checks: code, pairing, no answer key or answers, count only, can't advance/answer, takeover refused, follow, unpair, rollback and re-apply). `HUDDLE_SCREENS=1 node scripts/huddle-e2e.mjs …` 52 of 52 (29 new; casting adds 6: a TV at 1920×1080 and 1280×720, the host on a 390 px phone as the remote, a whole game, Play again, Show it here instead; the TV never requests the answer tables; every TV screen fits with nothing cut off). Without the migration the old 23 still pass. A 12-player, long-question run fits at both TV sizes.
  - **Not checked:** on a real TV browser (Samsung/LG) or a real Chromecast.
- **Practice → Games (27 Nov 2026, owner's request "more games, more trivia").** A fourth tab, Questions · Review saved verses · **Games** · Huddle (`?tab=games`, a game at `?tab=games&game=who|verse|books|which|first`; the ids are `GAME_IDS` in `games.ts`). Five games since the second round (below). All solo, built only from the app's own material. No AI and nothing paid.
  - **Where:**
    - Rules, rounds and scoring: `src/lib/games.ts` (seeded, pure functions).
    - Screens: `src/components/Games.tsx`.
    - Styles: `.gm-*` in `src/styles/games.css`.
    - Best scores and play counts: `gamesStore` (`bible-study.v1.games`, this device).
  - **Hub:** a dark hero ("Learn it by *playing*", games played, a Play button that rotates through the games) and the dotted panel with three white game cards. Each card has a small picture, a two-line blurb, the number of rounds and the best score.
  - **Who am I?** (8 rounds): four clues from the People profiles:
    - When/Where;
    - two moments joined by " · ";
    - family;
    - the title they're known by.

    The person's own name is masked "—" (`nameWords` skips "the/of/and/king/queen"). You start with one clue; each extra clue costs 100 (400/300/200/100). You pick from 4 portrait faces of the same testament. The answer shows all clues, the name and a Profile link. All 92 people qualify.
  - **Verse Builder** (5 rounds): one- or two-verse passages from the daily list. The real text from the installed edition is cut into at most 10 tiles of whole words. You tap them in order. A wrong tap shakes and costs 40; "Show the next piece" counts as a slip; each piece is worth 50. Passages over 170 characters get smaller type, so the stage keeps its height.
  - **Books in Order** (6 rounds): 5 books from one section plus its neighbours, shown as cover tiles. You tap them in canonical order into numbered slots. Finished slots show each book's section. 500 a round, −100 per slip, never below 100.
  - **Layout:** each game is a dark stage beside a side panel: the game name, points (charcoal) and best, a round tracker (pink tick, grey cross, ringed current) and How to play. The end screen shows the score and "A new best score" or your best, with Play again and All games.
  - **Heights:** the hub matches the other tabs (560 at 1440, 460 at 1024). Games keep the shared height at 1440. At 901–1200 px a game is 600 px tall, the same every round; below 900 everything stacks.
  - **Second round (27 Nov 2026, owner: "I really love them… can we add two more?"):**
    - **Which Book?** (6 rounds, 300 each): a verse from the daily list, its reference hidden, and four book covers of the same testament. Six different books per game. The answer shows the reference, its section and "Read it in context".
    - **Which came first?** (8 rounds, 200 each): two events from one timeline in `timelines.ts`, at least two steps apart, with no event (by name) twice in a game. Hebrews 11 is left out, because it follows the chapter's order, not the story's. Each card uses the event's painted picture, else its chapter picture, else a person in it, else its book cover. The answer marks First and Later with both references.
    - **Bug found and fixed:** `shuffled()` never returns the starting order, so with two cards it always swapped them and the earlier event was always on the right. The pair now uses a seeded coin, and a test checks both sides come up 40–60% of the time.
    - **Hub with five cards:** smaller pictures (68 px, 58 px at 901–1200) and one-line blurbs keep the shared height (560 at 1440, 460 at 1024). Each game has a `short` blurb used at 901–1200 px. A game played with 0 points now shows "best 0" instead of "not played yet".
    - **Fresh games, poster look and Emoji Riddles (4 Dec 2026, owner's request):**
      - **A new game each time:** every play gets a new seed, and `gamesStore.seen` remembers what each game dealt lately (up to 150 per game, this device), so `fresh()` in `games.ts` deals unseen people, verses, events and riddles first. Verse Builder, Which Book? and the Board's "Which book?" column use `src/content/game-verses.ts` (about 170 verses from all 66 books), not the 34 daily verses (`daily.ts` stays as it is: it drives the verse of the day).
      - **Each game looks like its hub picture:** chips for Verse Builder, a shelf of spines for Books in Order (headed by the parts its five books really come from), tilted covers, round faces, numbered cards for Which came first?, charcoal tiles for the Board.
      - **Emoji Riddles** (`?tab=games&game=emoji`, the seventh game): 184 riddles in `src/content/emoji-riddles.ts` (people, books, places, stories), each with a passage and a one-line clue. A game is 8 rounds, two of each kind, mixed; four answers of the same kind (same testament where possible); 300 points, a clue costs 100. The answer shows the portrait or cover and links to the passage. Tests in `tests/emoji-riddles.test.ts`. Seven cards on the hub still keep the shared height (560 at 1440, 460 at 1024; the "best" line is hidden at 901–1200).
    - **Bible Board (27 Nov 2026, owner's request):** a sixth game, our own category board (the owner described the 100–500 format; the name, look and rules are ours). `?tab=games&game=board`, played in `src/components/BoardGame.tsx` (not `GamePlay`), rules and boards in `src/lib/board.ts`, styles `.gm-bd-*` in `games.css`, tests `tests/board.test.ts` (6).
      - **The board:** 5 categories × 5 multiple-choice questions worth 100–500. Pick a square, answer, and the points go to whoever's turn it is; answered squares show a pink tick or a grey cross. 1 to 4 players on one screen, named in the side panel ("Your turn" / "Ann’s turn"), taking turns after each question. The end shows the winner, or the score and best for one player (`gamesStore`, id `board`).
      - **Ready-made boards are dealt fresh every time** (a new seed), harder as the value rises: Who am I? (the clue gets vaguer), Which book? (the other books get closer), Which came first? (events closer together; Hebrews 11 left out), Books of the Bible ("which book comes right after…", from Genesis to the minor prophets) and In the passage (the practice questions). Tests check the next book, the earlier event and the verse's book.
      - **The Study Guide's `create_board` tool** (spec in `spec.ts`, runner in `run.ts`) writes 5 categories × 5 questions with passages. `checkBoard()` validates it (references must parse, options must differ) and the board is saved and opened. The Practice starter "Make a Huddle quiz on the parables" became "Make a Bible Board on Hosea". Restart the dev server to load the tool.
      - **Saving:** `boardsStore` (`bible-study.v1.boards`, up to 30).
      - **Following the account (27 Nov 2026; applied to production with the owner's approval, "Then apply to live database"):** `supabase/migrations/20261202000000_boards_sync.sql` lets `user_state` hold a row named `boards` (the check constraint `user_state_name_check` gains one name; RLS and Realtime already cover the table). Rollback: `supabase/rollback/20261202000000_boards_sync.down.sql`, which first deletes every synced `boards` row (the boards stay on each device), because the old constraint can't return while such rows exist.
        - **In `sync.ts`:** `boards` is a single document with two extras. `merge` (`mergeBoards()` in `board.ts`) combines the device's boards with the account's on sign-in instead of the newer side replacing the other, so a board made before signing in isn't lost; a board deleted on another device while this one was away comes back (boards aren't covered by the deletion records of audit F10, §8). `optional` sends it in its own request, and if the database answers 23514 (the migration isn't applied), syncing boards stops for that session without touching the other documents. Live updates from another device replace the list, so a deletion there does carry over.
        - **Checked read-only on production afterwards:** the constraint now lists `boards`, the migration is recorded, row-level security is on and `user_state` is still in the Realtime publication.
        - **Tested on a local stack** (`boards-sync` run): before the migration, no boards row, prefs/reading/plans/practice still sync, the board stays on the device, and the refusal is exactly 23514. After it, the device's boards go to the account; a second browser on the same account with its own board combines both; the first browser gets the second's board live. After the rollback the old constraint is back, no boards rows remain, and the before checks pass again. Unit test: `mergeBoards` (7 board tests now).
      - **Sharing:** "Share link" copies `/practice?tab=games&game=board#b=<code>`, the board packed with deflate and base64url (about 2,000 characters for a ready-made board). It's after `#`, so it never reaches a server. Whoever opens it sees "A board shared with you", with **Add to my boards and play** or **Just play it**, and the code is taken out of the address.
      - **Hub:** six cards now. At 901 px and up the pictures are 92×66 (72×52 at 901–1200) to keep the shared height (560 at 1440, 460 at 1024).
      - **Checked** in headless Edge at 1440, 1024 and 390: board, question, answer, a whole 25-square game with two players, Save, Share and opening the link in a second browser; no console errors.
    - **Verse Builder in the look of its card (owner's request, same day):** the verse grows as chips, like the hub picture: the newest piece is pink and tilted (`.gm-chips > i.on`), and the loose pieces below lie a little crooked (`TILT` in `Games.tsx`, straightening on hover). Long verses get smaller chips.
    - **Tighter hub (owner's request, same day):** at 901 px and up the cards sit flush with the hero, top and bottom (the list has no padding or dotted background there), and the pictures are a little wider than tall: 96×72, or 80×60 at 901–1200. Measured: hero and cards both 271–831 at 1440 and 257–717 at 1024, with no blurb cut off.
    - **Tested:** `tests/games.test.ts` now has 12 tests. In headless Edge at 1440, 1024 and 390, and the hub at 768 too: nothing spills, all pictures load, both games played through to the end screen with their best score saved, no console errors.
  - **Bugs found while testing and fixed:**
    - The section was named `gm-books`, the same as the book-tile grid, so Books in Order rendered as 5 columns. It's now `gm-play-<id>`.
    - The round used to advance as soon as you answered. Now it moves only on "Next round".
    - Clue wording used to lowercase proper names ("moabite").
  - **Tested:**
    - `tests/games.test.ts`: 9 tests, including that no clue gives away a name.
    - A headless run through all three games at 1440 and 390, a whole Books game to its end screen and best score, and the hub at four sizes; no console errors.
- **Study Guide wrote `<point_at …/>` as text, over and over (fix, 28 Nov 2026; owner's screenshot on Daniel 1).**
  - **What happened:** the model (DeepSeek) wrote its tool calls into the answer as text instead of calling the tools, then repeated the same two until the reply ran out.
  - **Fix:**
    - **Hide and run:** `splitTextCalls` (`src/lib/guide/textCalls.ts`, used by `splitSuggest` in `GuidePanel`) hides any written-out call to a Guide tool, also one still streaming in. When the reply ends, the panel runs each distinct one once (at most 4) and keeps them out of the conversation history.
    - **Server guard:** `server/guide-api.ts` stops reading a reply once it holds 8 such tags.
    - **Prompt:** the system prompt (`spec.ts`) now says to use tools only by calling them, never as text, and never to repeat a call.
  - **Restart needed:** the server guard and the prompt load when the dev server starts, so restart `npm run dev`. The panel change is live at once.
  - **Tested:** `tests/guide-text-calls.test.ts` (4 checks). In the browser, a fake streamed reply with 12 repeated tags on Daniel 1 showed only the theme line, and boxed the "8" with its note once.
- **Study Guide follow-up chips (fix, 26 Nov 2026):** the model sometimes writes `<Suggest>…</Suggest>` with a capital S, and the raw tag showed in the answer. `splitSuggest` (GuidePanel) and `speakable` (Narrate) now match it in any case, with a unit check in `tests/voice.test.ts`.
- **Practice → Review saved verses, redesigned in the Notes & Saves style (26 Nov 2026)** (`src/components/ReviewSaved.tsx`, `.rv-*` in `src/styles/pages.css`, built on the `.nb-*` start-page classes):
  - **Nothing saved yet:** a start page like the Notes one. The dark hero (Psalms cover) reads "Hide the word in your *heart*", with three steps (Bookmark a verse, Recall it, Reveal and check) and Start in John 3 / Open the Reader. Next to it, the dotted panel shows an example memory card of John 3:16, marked Example, with a Caveat margin note.
  - **With saved verses:**
    - **Flashcard:** a dark card with "Saved verse N of M", New or "Reviewed 2× · yesterday", and the reference large. The words stay hidden behind soft lines until **Reveal**; light serif text, centred. Buttons: **I knew it** (enabled after revealing; records the review), Skip, Open in Reader.
    - **Queue:** the dotted panel with "Your queue", today's progress bar, and one row per bookmark, never-reviewed first, each marked New or with a count and when. Clicking a row opens that verse. A link goes to all bookmarks in Notes & Saves.
    - Both sides share the Notes start-page height, and stack below 900 px.
    - **Queue panel restyled (27 Nov 2026, owner's request):**
      - **Header:** a "Memory queue" eyebrow, "Your *queue*" (serif accent) and a pink progress ring for today (e.g. 1/5).
      - **Counts:** three white tiles: New, Done today, Saved.
      - **Rows:** each has its book's cover thumbnail (`/covers/thumb/<BOOK>.webp`), the reference, the book and "saved <when>", and a status chip (New, or ✓ 2× · today). The row being reviewed is charcoal, like the flashcard, with "Up now".
      - **Fewer than 4 verses:** a dashed tip card suggests bookmarking more, with Open the Reader.
      - **Bottom:** "All bookmarks in Notes & Saves" is a white pill.
      - **Height:** at 901 px and up the panel keeps the shared start-page height. A long list scrolls inside, with the scrollbar hidden and a fade at the bottom edge.
      - **Checked** with 1 and 5 bookmarks at 1440, 1024, 768 and 390 on the cloud-off server: equal heights, nothing off the screen, no console errors.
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
- **Hosea's family (27 Nov 2026, owner's request):** Hosea, Gomer, Jezreel, Lo-Ruhamah and Lo-Ammi now have People pages, profiles (name meanings, life events, lessons), hover cards in the Reader (`src/content/characters-hosea.ts`) and a family tree, "Hosea’s family" (Beeri → Hosea + Gomer → the three children; Gomer's father Diblaim is listed on her card).
  - **The text, faithfully:** only Jezreel is "bore *him* a son" (1:3); 1:6 and 1:8 say "she bore". The tree still draws all three as Hosea's, as most family trees do, with a comment in `family.ts`. Hosea 3's woman isn't named, so the profiles say "most readers take her to be Gomer". "Jezreel" also names a valley and a city, and the Reader links every "Jezreel" in Hosea to the boy's page.
  - **Portraits:** Hosea's is a copy of his author portrait (`x-author-hosea`, free). Gomer, Jezreel, Lo-Ruhamah and Lo-Ammi are new (4 xAI calls, owner asked for "the Hosea image"; briefs in `scripts/paint-missing.mjs`, originals in `assets/generated/`).
  - **Story clips:** "Hear … tell the story" makes a new voice clip on its first press (paid, `/api/voice`), as for every person. None were made for these five.
- **Margin notes with explanations (27 Nov 2026, owner's request):** a note written on the page (`InkNotes.tsx`) now shows its heading in pink and, under it, the note's explanation in smaller pencil handwriting (Caveat, charcoal `#3a3a3a`, `.ink-body` in `reader.css`), like a study note. An explanation over 220 characters shows its first seven lines and opens fully when clicked.
  - **Margin:** 280 px instead of 200 (`GUTTER` in `InkNotes.tsx` and `.reader-main.has-ink` in `reader.css` keep the same number). Notes are placed by their measured heights, so a long note pushes the next one down and nothing overlaps. Phones keep the numbered pins.
  - **Cost of the wider margin:** at 1440 the text beside the notes is about 580 px wide instead of about 660, so some lines wrap sooner. At 1920 it's unchanged in practice.
  - **Study Guide:** `write_margin_notes`' `explanation` now asks for 1 to 4 sentences (at most 60 words), short when one thought is enough. The tool list loads when the dev server starts, so restart it.
  - **Checked** with four notes on Hosea 11 at 1440, 1920, 1024 (all in the margin, no overlap, nothing past the column, the long note opening 144 → 204 px) and 390 (four pins); no console errors.
- **Usage meters in the account menu read 0 on the dev server (checked 27 Nov 2026): that's how it's built, not a fault.** The menu reads `my_usage()` from Supabase, which only the hosted server (`npm start`, `server/prod.ts` with `supabaseRuntime`) writes to. On `npm run dev`, `admit()` uses the local runtime: everyone is "owner", with no limits, and use is counted in `.data/records/usage-owner-<day>.json`. On 27 Nov that file held 38 Guide messages, 960 characters of listening and 3 pictures, while the menu showed 0. Cached clips (`cached: true`) never count, because nothing new was made.
  - **Since 27 Nov the dev server's menu shows this computer's count** (owner's request): `GET /api/usage-local` (dev and preview plugin only, in `guide-api.ts`; 404 wherever `requireUser` is on) returns the local counts, `fetchMyUsage()` uses them in development with the plan's limits from the database, and the menu says "Counted on this computer (the dev server), which doesn't limit use." So a meter can go past its limit there (46 / 30). Restart `npm run dev` to load the route.
- **Test data left in production Supabase** by the check (the dev server syncs): a few anonymous guest profiles, plus one note ("Test note (agent check)"), a highlight and a bookmark on Psalm 23:1. Remove them only if the owner asks.

### Phones and the installed app (28 Nov 2026)

The owner asked for the app to feel made for phones and to be installable. Desktop and tablet are unchanged: every phone rule sits in `src/styles/phone.css` inside `@media (max-width: 600px)` (or uses `env(safe-area-inset-*)`, which is 0 off notched phones). This was **checked pixel for pixel**: 14 pages at 1440, 1024 and 768, each screenshotted with `phone.css` on and then off, and all 42 pairs were identical.

- **Installable (PWA):**
  - `public/manifest.webmanifest`: "Bible Study" / "Bible", `display: standalone`, start `/`, theme `#FD1843`, charcoal background `#141414`.
  - `public/icons/`: 192 and 512 (rounded charcoal tile), maskable 192 and 512 (full-bleed, wordmark inside the safe circle), `apple-touch-icon.png` 180. Each shows the white disc with the "Bıble" wordmark (Geist, pink dot), drawn in headless Edge from the real font.
  - `index.html`: `viewport-fit=cover`, manifest and Apple touch icon links, `apple-mobile-web-app-capable`, status-bar style `default`.
  - **Colour:** `theme-color` is the page's light grey `#f4f4f4` everywhere, and so is the manifest's `theme_color`. The pink at first made the iPhone's status bar (time, battery) a band of colour above the app, and the owner asked for it to blend in. Not checked on a real iPhone.
  - **Service worker** `public/sw.js`, registered in `main.tsx` only in production builds (not on the dev server, not in the e2e build):
    - On install it caches the shell (`/` plus the hashed scripts, styles and fonts it names).
    - Pages are network-first, so a new build shows at once, with the cached shell used when offline. `/assets/*` is cache-first, capped at 160 files.
    - It **never** touches `/api/*`, `*.mp3`/audio/video, or range requests. Pictures are left to the browser cache.
    - Bump `VERSION` in it to drop all old caches.
  - **Production server** (`server/prod.ts`): `.webmanifest` is served as `application/manifest+json`; `sw.js` and the manifest are `no-cache`.
  - **Checked** on the real production server (a cloud-off copy built into the scratchpad, run with `node dist-server/index.mjs`):
    - the worker was active and controlling the page;
    - the manifest had no errors, and Edge's `Page.getInstallabilityErrors` returned none in a normal profile;
    - all icons returned 200;
    - the caches held only the shell, assets and icons, with no `/api` or audio, even after fetching `/api/health`, `/api/drama/…`, a Huddle mp3 and a range request;
    - offline, `/plans` still opened the app.
  - **On the owner's phone:** browsers allow a service worker only on https or localhost. Over home Wi-Fi (`http://192.168.40.29:5173`), **iPhone Safari → Share → Add to Home Screen** still works (icon, name and standalone come from the head tags). Android Chrome's "Install app" needs https, for example the hosted site. The dev server never registers the worker.
- **The phone frame:** edge to edge, with no grey window border (`--gutter: 0`, square workspace) and a 60 px top bar.
  - **iPhone edges (owner's iPhone 16e, installed to the home screen):** there were two problems.
    - **Top:** the band around the time and battery was `--outer` grey (`#e7e7e7`, the `html` background), not the page's `#f4f4f4`. On phones `html, body` are now the page colour.
    - **Top, third round** (owner: "the fade should be inside the safe zone, where the time and battery are, not a new fade below it"):
      - **Status bar style:** with `default`, iPhone draws its own solid bar behind the clock, so the page can't go under it. The undocumented `white-translucent` was tried next and **ignored on the owner's iPhone 16e** (still a solid bar). So the owner chose, from three options, "Under the clock, light fade": `index.html` uses **`black-translucent`**. The page runs under the clock and fades there, and iPhone shows the time and battery in **white** in this mode. That's hard to read on light pages, and the owner accepted it. `black-translucent` is deprecated in WebKit, so if a future iOS drops it, it falls back to the solid bar.
      - **The fade:** `.workspace::before` covers only the safe zone + 6 px. It is see-through: page colour 55 % → 0 with a 5 px blur. At 90 % it read as a solid strip on the iPhone. `.app` has no top padding; `.topbar` and `.page` start below `env(safe-area-inset-top)`.
      - **Bottom gap that came with `black-translucent`** (owner: "you destroyed the bottom… a really big padding"): this is a known iOS bug, with reports in openchamber #2287, 0xchat PR #135 and Coffee-SNOB PR #7.
        - **The bug:** in a home-screen app with the translucent status bar, `innerHeight`, `100%` and `100dvh` are short by the top safe area. The app and everything pinned to the bottom stopped about 47–59 px above the real bottom.
        - **First fix (wrong):** `.app` was made `position: fixed` and reached past the gap, with the bar pinned 24 px from the real bottom. On the owner's iPhone the bar was then **cut off by a light strip**: iOS clips anything pinned to the screen (`position: fixed`) at the shorter height.
        - **Current fix:**
          - **`main.tsx`** measures the shortfall as `--ios-gap`: the screen height minus `innerHeight`. It is set only on iOS, only in the home-screen app (`display-mode: standalone` or `navigator.standalone`), and only when it equals the top safe area (read with a hidden probe), so it is 0 everywhere else. When it's above 0, it adds the class `html.ios-gap`.
          - **`phone.css`** then makes `html`, `body` and `#root` `100dvh + gap` tall, so the page itself is full height, as the developer reports recommend (`100lvh`). `body` and `#root` are positioned, and the bar, toasts, drawer, scrim, dialog overlays and the Study Guide are `position: absolute` inside that page instead of `fixed`. Without the class nothing changes.
          - **Not covered:** the Studio inspector sheet stays `fixed`, so in the bug case it ends about 47 px above the bottom.
        - **Checked by faking the bug in Edge** (iPhone user agent, `navigator.standalone`, a 390×797 layout on an 844 px screen, insets 47/34):
          - the class is on and the gap is 47;
          - `#root` and the app end at 844, and the bar sits at 820, the same as on an iPhone without the bug;
          - a Safari tab and Android are unchanged (gap 0).

          Edge doesn't reproduce iOS's clipping, so only the owner's phone can confirm it.
      - **iPhone reads the status-bar meta only when the app is added to the Home Screen,** so remove it and add it again after a change.
      - **The other two options offered:** a soft charcoal fade, to keep the white clock readable, or back to `default`, a solid bar with a dark clock.
    - **Bottom:** the app stopped above the home indicator, which left a strip. Now `.app` has no bottom padding, so the page runs to the bottom edge behind the bar, and every page keeps its last lines clear of the bar and the home indicator.
  - **Checked** with Edge's safe-area emulation (`Emulation.setSafeAreaInsetsOverride`, top 47 and bottom 34, as on an iPhone 16e) at 390, 375 and 360 on 12 pages. Not checked on the phone itself.
  - **All text fields are 16 px on phones,** so iPhone never zooms the page into a field.
- **Bottom menu bar (owner's request, same day: "instead of having sidebar… a menu bar at the bottom… maybe five… medium round… padding from the bottom"):**
  - **What it is:** `TabBar` in `Shell.tsx`: Home, Read, Library, Notes and **Plans** (since 30 Nov 2026; before that the fifth tab was More and then Profile). There is no drawer on phones.
  - **Profile** (`/me`, `src/pages/Profile.tsx`, `.me-*` in `phone.css`; owner: "change that one, maybe profile or setting", then "remove [Profile from the bar]… the setting at the top should send us there… the icon should be exactly the same") opens from the **sliders icon at the top**. On phones that icon is a link to `/me` (`.topbar .me-link`, pink while you're there); on computers it still opens the Reading settings dialog. The page:
    - **Account:** a dark card with your photo or initial (or the guest icon), name and plan, and the sync line. Guests get Create a free account / Sign in; with the cloud off it says "This device".
    - **Below it, iPhone-style grouped lists** (the Reading settings `.rs-*` pieces): Today's use (signed in), **Settings** → Reading settings, and Account → Usage dashboard (admins) and Sign out.
    - **Today's use loads with a skeleton** (owner: "first I see empty space and then it shows"): while `useMyUsage` is still loading, the group shows the three meters' shape as shimmering bars (`.me-skel`), so nothing jumps in. Checked by placing the same markup on the page, since the cloud-off server has no signed-in account.
    - **Only things about you** (owner, 30 Nov: "This is a profile… don't add [study] right there"): Study Plans and Practice are reached from the Home shortcuts, not from Profile.
    - **The page also works on computers** (one centred column), but only phones link to it.
  - **Study Studio and Maps & Timelines aren't reachable from the phone's navigation** (owner: "we don't need the study studio, and the map timeline"). The Studio card on Home is hidden on phones too. Their pages still work if opened directly.
  - **Home shortcuts:** two cards right under the hero (`.ov-shortcuts`, phones only; hidden on computers, which have the rail). The row must span the Home grid (`grid-column: 1 / -1`); without it the cards were squeezed into one of 12 columns.
    - **Practice:** a solid pink icon tile with a white icon (owner: "solid color… the icon can be white… it should be visible"), and since 30 Nov the same charcoal-and-pink card as Huddle (`.ov-sc-dark`, shared by both; owner: "that color should be on the practice… beside the Huddle").
    - **Huddle** (since Study Plans moved into the bar; owner: "Huddle… is harder to find… give it a style"): `/practice?tab=huddle`, a charcoal card with a pink glow, a pulsing pink **LIVE** badge and "Quiz with your group" (`.ov-sc-dark`, `.ov-sc-live`).
    - **The Practice queue card** stays white (the owner tried it in the Huddle style and asked for the original back); on phones only its number badges and its Practise button are pink.
  - **Top bar on phones:** the sliders icon takes History's place (`.recent-btn` is hidden; the recent chapters are on the Home hero), next to Search and the Study Guide. It opens Profile (see above).
  - **The drawer:** the phone-only extras added for More (`.in-tabs`, `only-phone`, `kb-help`) were removed; tablets (601–1023 px) keep the original full drawer.
  - **Look (owner's later rounds):** dark glass, a little darker since 30 Nov (`rgba(12,12,12,.93)` with a blur; it was `rgba(22,22,22,.86)`), 64 px tall, 12 px in from the sides, with 20 px corners (26 px until 30 Nov; owner: "decrease it… a small curve, don't make it square").
    - **Position:** `--tab-bottom` = `max(8px, safe-area-bottom − 10px)` above the bottom, so 24 px on an iPhone (just above the home indicator) and 8 px elsewhere.
    - **The current place:** a pink icon and label only. The owner asked twice for no pill or border around it.
  - **It floats:** the page scrolls on underneath it. Earlier the workspace ended above it, which left a visible band, and the owner said "there's another container". `.app.has-tabs .page` gets room at its end, flush pages (Studio) end above it, and the Reader's selection bar and toasts sit above it.
  - **Top bar:** the top buttons also float over the page, with no band. `.topbar` is absolute and `.page` starts 60 px down. The hamburger and History are hidden there on phones; Reading settings shows.
  - **Huddle:** a Huddle game (`/play/<id>`) has no bar.
  - **Desktop:** the bar is hidden there (`.tabbar { display: none }` outside the phone query).
- **Page titles:** 31 px. The serif accent is `inline-block`, so it moves to the next line as a whole phrase ("Notes & Saves / *yours, on this device*") instead of splitting mid-phrase, and short ones ("Genesis *guide*") stay on one line.
- **Home:**
  - **Header:** the greeting is two lines and the "Open Study Studio" pill is hidden (Studio has its own card).
  - **Hero:** owner's later rounds: "continue at the bottom, make it shorter", then "recent beneath the paragraph, like the original". It now runs top to bottom:
    - the name on one line ("Hebrews *chapter 11*", 38 px);
    - a two-line blurb;
    - the **Recent** chips (one swipeable row, hidden when there is only one);
    - the compact chapter panel;
    - **Continue reading** (52 px) at the bottom.

    The "Continue reading" chip and the section tag are hidden. `.ov-hero-text`, `-actions` and `-art` are `display: contents` there, so their pieces can be reordered.
  - **Height (29 Nov, owner: "can it give it like a little bit height?"):** the hero is `min(510px, 64vh)` tall (it was about 430 px), with 18 px gaps, more padding, a 40 px title and a roomier chapter panel.
    - **Layout:** the name and blurb sit at the top, and Recent, the chapter panel and Continue reading form one group at the bottom (`margin-top: auto` on the Recent row, or on the panel when there is no Recent row).
    - **The button:** Continue reading is `flex: none` at 54 px. Without that it took all the extra height and became a 130 px pill.
    - **Checked** at 390 and 360 with the safe areas on: on a 390 × 844 phone the whole hero sits above the menu bar. Desktop Home is pixel-identical.
  - **Order:** the daily items come first (hero, plan and person of the day, verse for today), then books, practice and the rest.
  - **Books:** the 12 books are one sideways-scrolling row instead of four rows of tall covers.
    - **Two at a time, with arrows (30 Nov, owner: "show me two… an arrow from left and right… on top of the image"):** each book is half the row (`calc((100% - 10px) / 2)`, 210 px tall), so two show in full instead of two and a half.
    - **The arrows:** round dark-glass buttons over the pictures at the left and right step one book (`Shelf` in `Home.tsx`, `.ov-shelf-nav`). Both always show and the row **loops** (owner: "it should go in loop"): Next on the last book goes to the first, Previous on the first to the last.
    - **Exactly two, and the reading ring whole (owner, from the phone: half of the next book showed on the right, and the pink ring on the book being read was cut at the top):** the row used to bleed into the card's padding (`margin: 0 -18px`), which let a third book peek in. Now it is `margin: 10px -4px 0; padding: 4px 4px 6px`, exactly two books wide, with 4 px of room all round, so the 2 px ring isn't clipped by the scroll area.
    - **Computers:** the wrapper is `display: contents` and the arrows are `display: none`, so the 6 × 2 grid is unchanged (checked at 1440: 12 books, 6 columns, 2 rows; the e2e Home grid check passes).
    - **Checked** at 390 and 360: two books fully visible and none partly, each press moves one book (166 / 151 px), Previous at the start jumps to the end and Next at the end to the start, and the reading book has 4 px of room above and beside it.
- **Reader:** the control bar (`.reader-bar`) is **hidden on phones** (owner: "you don't need that navigation"). Nothing is lost:
  - the passage pill at the top picks the book and chapter;
  - the player plays the chapter;
  - Reading settings has text size, verse numbers and focus mode;
  - the end of the chapter has previous and next.

  The edition line under the title is just "World English Bible (WEB)" (the variant is `.ed-variant`, hidden on phones; the button still opens the full details).
- **Dialogs** (add a passage, new study…) rise from the bottom as sheets with a handle, while small centred confirmations stay centred.
  - **Study Guide on phones** (owner: "its own page… white… like a chat page", then "design it in really good style"): a full-screen white chat page.
    - **Size and position:** it uses `top: var(--vvt)` and `height: var(--vvh)`, from a `visualViewport` listener in `main.tsx`.
    - **The bug this fixes:** on the owner's iPhone, tapping the message box made the chat "disappear and show a different page". iPhone pans the screen up when the keyboard opens, and the panel stayed at the old top, so the page underneath showed through below it. Now it follows the visible area.
    - **Second round (30 Nov, owner: "every time I try to type… it's gone… it goes somewhere else"):** after the bottom-gap fix the chat sits inside the page in the home-screen app (`html.ios-gap`, `position: absolute`), but its top was still the screen-based `offsetTop`. When iPhone also scrolls the page to show the field, the two disagree and the chat slides off.
      - **First fix (not enough):** `--vvt` became `visualViewport.pageTop`, so the chat followed the page's scroll. The owner still saw it move ("try again"), probably because iPhone can also scroll other parts of the app to show the field.
      - **Second fix (not enough):** while the keyboard is open, `html.kb-open` pins the chat to the screen (`position: fixed`) at `offsetTop` with the visible height. The owner still saw the page below the chat.
      - **The real cause (third round, 1 Dec, owner: "the whole page get pulled up… I can see the previous page from the bottom"):** iPhone can shrink `innerHeight` itself while the keyboard is open. The keyboard test (`vv.height < innerHeight − 120`) then said "no keyboard", and the gap check saw a "shortfall" equal to the keyboard. So typing dropped `ios-gap` (the whole layout changed), reset the scroll and left the chat at the top while iPhone panned the screen down. Reproduced in Edge by shrinking `innerHeight` with the stand-in keyboard: the chat sat at 0–400 while the visible area was 250–650.
      - **Current fix (`main.tsx`):**
        - the keyboard is judged against the tallest `innerHeight` seen at this width (reset on a width change, such as rotation);
        - the gap and `ios-gap` are re-measured only with the keyboard closed;
        - for one second after a field gains or loses focus, the measurements are taken every frame too, because iPhone's events can lag behind the keyboard's slide.
      - **`phone.css`:** with the keyboard open the chat is fixed, and it spreads white around itself (`box-shadow: 0 0 0 100vmax #fff`), so the page never shows, even while the chat is catching up.
      - **Reset:** once the keyboard has gone, any page scroll iPhone made is put back to 0, because the app never scrolls as a page.
      - **Tested in Edge** with a stand-in `visualViewport` (400 px visible, page scrolled 40; then shifted 250 and scrolled 20), with `innerHeight` shrinking along with the keyboard and without:
        - the chat matched the visible area each time, with the message box just above the keyboard, and returned to full screen afterwards;
        - `ios-gap` stayed on;
        - with the events held back, the space below the chat was white.

        Only the owner's phone can confirm it.
    - **Design (CSS only, in `phone.css`):**
      - a 56 px header with round grey buttons (new conversation, close);
      - the empty page sits low, near the thumb: a 64 px orb, a centred 28 px "What shall we explore?", and the starters as two columns of soft grey tiles;
      - replies are grey bubbles at 15.5 px, and the suggested next questions are grey pills;
      - the message box is a grey 52 px pill at the foot, clear of the home indicator.
    - **The "draw on the screen" pen** is hidden on phones, because the chat covers the page.
    - **Computers** keep the floating panel.
  - **Caution:** `bible-dev-local` (`--mode e2e`) still sends Study Guide messages to DeepSeek; the Guide shows "LIVE" there. One test question was sent on 28 Nov while checking this layout.
  - **Passage picker on phones** (`PassagePicker.tsx`, `.pk-*`): no "Type a reference" field, because the keyboard covered the sheet. You pick a book, then a chapter:
    - the books show Old or New Testament as two columns of cover tiles;
    - a one-chapter book opens straight away;
    - the chapter step has "‹ Books" and 52 px chapter buttons, with the open chapter in pink;
    - both steps share one height (80 dvh).

    Computers keep the original picker.
  - **Search on phones:** a floating pop-up card 10 px under the status bar, 12 px in from the sides and rounded all round (30 Nov; owner's iPhone screenshot showed it hanging from the top edge and looking cut off under the clock). It stays near the top, so the keyboard can't cover it. There's a **Cancel** button (`.sr-cancel`) and no Esc or arrow-key hints, the field is 16 px (so iPhone doesn't zoom in), and the results are at most 46 dvh.
- **Smaller fixes:**
  - **Bible Cinema player on phones** (owner's requests, three rounds):
    - **One row:** the first character (a long name gets "…"), "+N more" with two faces, and **Scenes** on the right. `CastChips` in `CinemaPlayer.tsx` shows 1 chip instead of 2 at ≤ 600 px.
    - **The wave/bars switch** sits in the player's **top-right corner**, beside the "Bible Cinema · Dramatized" label, which shortens with "…".
    - **The lists:** the Scenes list opens across the player's width, above the row, with 52 px rows. The "+N more" list opens from the row's left edge. Both stay on screen.
    - **Before:** two chips plus "+5 more" ran off the edge, and the switch fell onto a third row.
    - **Checked** at 390 and 360 with the published Daniel 3 manifest (read once from the dev server and served locally). 1440 is unchanged: two chips, with the switch on the right of the row.
  - **Voice strips** (Person of the Day): the second line now shortens with an ellipsis before the waveform instead of running into it.
  - **Plans:** the category and progress filters stay on one line and scroll sideways.
  - **Library:** the five numbers sit in one even row, with no empty band under the portraits.
  - **Library filters match the tab bar** (30 Nov, owner: "the search is not the same as the filter… same as for the Old Testament, New Testament"). On phones each is a full-width white pill with the tab bar's shadow, and the chosen item is charcoal:
    - **Books:** the "Find a book" search (54 px) and the Both · Old Testament · New Testament switch (`.lx-toolbar`, equal segments).
    - **People:** the "Find a person" search, with the two menus (Everyone, By era) as white pills under it; `.people-tools` loses its box.
    - **Scenes:** the categories (`.people-filter`) are one sideways-scrolling pill bar, like the Books · People · Scenes tabs, with the counts in chips (pink on the chosen one). They used to be underlined links wrapping onto three rows.
    - **Checked** at 390 and 360; desktop is pixel-identical.
  - **People:** the person page no longer scrolls sideways at 360 px (`.speaks` grid).
  - **Sign in / create account on phones** (owner: "the same design, but full page instead of floating in the centre"):
    - **Layout:** `AuthDialog` fills the screen. The pink (create account) or charcoal (sign in) panel is on top with the logo, headline, line of text and perks; the Psalm 119 verse card is left out on phones. The tabs, heading and form follow, and the whole page scrolls as one. The panel runs under the status bar.
    - **Close:** a frosted round button at the top right.
    - **No keyboard on opening:** `initialFocus=".auth-close"` on phones, so the cursor isn't put in a field and the keyboard doesn't open by itself.
    - **Checked** at 390 and 360 with the safe areas on, both tabs. 1440 still shows the floating two-column card.
  - **A person's page on phones** (owner: "the image of the person I cannot see… the text is covered"):
    - **The portrait** is now a full-width picture at the top of the dark card (`.pp-bg`, 1 : 1.08, focused 64 % 16 %), fading into the dark. The back and previous/next buttons sit over it.
    - **Below it:** the chips, the name (`min(46px, 11.2vw)`, so "King Nebuchadnezzar" fits on two lines), the buttons, the quote card and the numbers.
    - **Fixed along the way:** the quote card's label wraps between words, and the reference doesn't split.
    - **Before:** the text sat on the face, the name ran off the edge, and the quote card and "Jonah →" were cut on the right.
    - **Checked** at 390 and 360 (Nebuchadnezzar, Ruth). The 1440, 1024 and 768 person pages are pixel-identical.
  - **Segmented switches** are 40 px tall.
- **Study Studio on phones** (`Studio.tsx`: `isPhone()` = `(max-width: 600px)`):
  - **Opening:** a study opens in the **Outline** and stays there when a note or person is added; Canvas is one tap away.
  - **Tools:** they sit in one horizontal bar, at the bottom of the Outline (passage, note, prompt, person, picture) or at the top of the Canvas (plus select and connect), so they clear the zoom and Auto-connect pills. Their menus open as a sheet.
  - **Hidden on phones:** drawing tools, Focus mode, undo/redo (removing a card still offers Undo in its toast), the menu chevrons, and the Outline's x/y and nudge arrows.
  - **Inspector:** a bottom sheet (74 dvh, with a handle).
  - **"Connect to another card"** in the inspector now switches to the Canvas (and on phones closes the sheet) so the second card can be tapped. Before, it did nothing from the Outline; this also applies on computers.
- **e2e:** at 390 the studio step now opens the Outline and taps a card title, instead of tapping a canvas card. It checks that the phone opens in the Outline and that the inspector sheet is open and on screen. The phone step now checks the bottom bar (Home, Read, Library, Notes, Plans), the two Home shortcuts (`/practice`, `/practice?tab=huddle`), and that the top sliders icon opens Profile (`/me`) with Reading settings. It is still 51 checks.
- **Studio dock on phones:** its menus open as a sheet just above it (`bottom: 164px`). It is centred with `margin-inline: auto`, not a `transform`. A transform made the dock the reference box for its fixed-position menus, which then opened only as wide as the dock.
- **Checks on 28 Nov:** tsc clean; eslint has only the known `StudioCanvas.tsx` warning; 343 unit tests pass; `build` and `build:server` pass; e2e 51 of 51. Screenshots at 390, 360, 768, 1024 and 1440 are in the session notes folder.

### Study Plans page (29 Nov 2026)

The owner liked the plan cards and asked for three changes on `/plans` (`PlansIndex` in `src/pages/Plans.tsx`, `.pl-*` and `.ms-*` at the end of `src/styles/plans2.css`).

- **Filter bar:** the old category tabs and the row of progress pills became one white panel in the Notes & Saves style.
  - **Progress** is a segmented control (All · In progress · Not started · Completed) with a count chip each; the chosen one's count is pink. On phones the labels shorten to All · Started · New · Done.
  - **Category** is the styled `Select` ("All categories", the four categories and "My plans" when the Study Guide has made one), with counts in the list.
  - **Status line** under a hairline: "34 plans", or "17 of 34 plans · Old Testament · not started" with **Clear filters ×**. An empty result says why and offers "Show all plans".
  - Below 900 px the category takes its own full-width line. The old `.plans-cats` / `.plans-filter` styles were removed (including their phone rules in `phone.css`).
- **Plans · Teachings · Podcasts switch:** a pill switch beside the title (charcoal when chosen, pink icon; "Soon" marks on the two new ones), kept in the address as `?view=teachings` / `?view=podcasts`. The heading follows it ("Teachings *to listen to*", "Podcasts *conversations on Scripture*"). On phones it is three equal columns under the title.
  - **Teachings and Podcasts** (`src/components/MediaShelf.tsx`) show an honest "Coming soon" start page built on the Notes start-page classes: a dark hero (1 John and Colossians covers, which have no painted text) with three points and links to the plans and the Reader, and a dotted panel with a **Layout preview** card made only of placeholders. No teaching, speaker or episode is made up.
  - **Data shape:** `src/content/teachings.ts` (`Teaching`, `PodcastShow`, `PodcastEpisode`, `Speaker` with `aiVoice`, a Storage `audio` path, measured `seconds`, a spoken-content `notice`, optional `planId`). **All three lists are empty on purpose**, and `tests/plan-covers.test.ts` checks that. Add an entry only for a real, approved recording; the list view for real entries is not built yet.
  - **Not decided:** what teachings and podcasts will be and how they are made. Proposed to the owner (29 Nov): see the notes below. Any generated audio goes through the same gates and ledger as Bible Cinema.
- **Plan covers:** every plan can have its own painted cover in `public/plans/<id>.webp` (+ `thumb/`). `PlanCover` uses it only when the id is listed in `src/data/plan-covers.json`, else the plan's portrait or scene (`PLAN_IMAGES` / picture plans), else its book cover. User-made plans keep their own painted covers.
  - **Briefs:** 35, one per plan, kind `plans` in `scripts/paint-missing.mjs` (`PL()`, `PLAN_FRAME`: subject centred or a little right and in the upper two-thirds, since the card darkens the bottom for the title and the plan page darkens the left; `JESUS` matches the `x-jesus` portrait; people with People portraits are described as in them; Revelation uses `REV_STYLE`). After a run the painter rewrites `plan-covers.json` from the files in `public/plans/`.
  - **All 35 painted (29 Nov 2026; owner, through the main session: "for the plans for all of them, you have to generate new cover"; 35 xAI calls, 35 of 35 succeeded).** Originals in `assets/generated/plans-<id>.jpg` (this computer only); `plan-covers.json` lists all 35, so every card and plan page now shows its own cover. Looked at one by one:
    - **Philippians** had made-up lettering painted on a sheet in the foreground ("Lutipians 1:73"), and **Passion Week** an anachronistic religious icon on the upper-room wall. The briefs now forbid that, and both were **repainted (owner: "Yes, repaint both"; 2 more xAI calls, 37 in all)**: Philippians now has a rolled scroll and no writing anywhere, Passion Week bare walls. The first versions are in `assets/replaced/plans/` (and `thumb/`).
    - The others match their briefs; the Exodus tablets are blank as asked.
- **New plan, "Daniel: Faithful in Babylon"** (`daniel-babylon` in `plans-more.ts`, after Jonah; 7 sessions on Daniel 1, 2, 3, 4, 5, 6 and 7; Old Testament, Beginner; people Daniel and Nebuchadnezzar). The owner asked for "one more plan" without naming it. Daniel was chosen because it is the app's most complete book in audio (Scripture Audio and Bible Cinema 1–12 published) yet had no plan, and no plan was about faithfulness under a hostile power. Every quoted phrase in its questions was checked against the WEB text. Its cover: the aged Daniel calm among the lions at dawn, Darius at the opening (Daniel 6:19–22), a different moment from the Daniel book cover.
  - **Tested:** with a stand-in picture (removed again), the card used `/plans/thumb/<id>.webp` and the plan page `/plans/<id>.webp`. `server/prod.ts` serves `index.html` for the `/plans` route even with a `public/plans` folder.
- **Checked** on `bible-dev-local` at 1440, 1024, 768, 390 and 360: no horizontal overflow, cards equal height in every row, the category list and filters work, both coming-soon views; after painting, all 35 cards load their own cover. tsc clean, eslint only the known `StudioCanvas.tsx` warning, 371 unit tests, both builds, e2e 51 of 51.

### Cleanup before release (30 Nov 2026; owner: "clean up all unwanted audio, all unwanted picture… make everything production ready")

- **Storage (owner chose "Delete them"):** every Cinema version that wasn't live was removed: 136 files from 49 episodes (485 MB), plus `drama/archive/DAN-3-george.*`. Each episode's `published.json` was re-read first and the live version never touched. Afterwards `storage-audit.mts` shows 188 episodes, 188 live, 0 old versions, and the code's version equals the live one for every episode. **There's no rolling back to an older version now**; only the asset cache can rebuild one (remix, free).
- **This computer (owner: "WAVs and old renders"):** the 69 render folders of versions that aren't the code's version (8.9 GB) and every working WAV in the live renders were deleted, 17.2 GB in all. Kept: the live renders' MP3s, stems (FLAC, used by `masking.py`), reports and transcripts; the asset cache `.data/cinema/assets`; and `.data/cinema/local` (the free local sound recipes, which are WAVs and must stay).
- **Pictures:** `unused-art.mts` (`.data/cinema/tools/`, free) lists pictures in `public/` that nothing refers to. The only real ones were the old Revelation 2, 3, 19 and 22 chapter paintings, replaced by the `REV-<n>-reader.webp` set. They were moved to `assets/replaced/chapters/` (and `thumb/`), and their four `R()` briefs (and `R` itself) were removed from `scripts/paint-missing.mjs`, so the painter won't repaint them. Its other hits are false positives: scene variants (`sceneImg(id, size, k)` builds `-2`, `-3`…) and the author portraits Reader.tsx names at runtime (`x-author-luke`, `x-author-chronicler`).
- **Git:** `brag-output/` (the 83 MB launch video) and `supabase/.temp/` are ignored. ESLint now ignores `.data`, `assets`, `brag-output` and the build folders, so a scratch file can't fail `npx eslint .`.
- **Still not made (needs credit or the owner's choice):** Cinema Job 3–42 and 1 Kings 8–22 (after the 30 Dec renewal); Scripture Audio Job 18–42 (the owner hasn't decided: Fish now, which changes the narrator at chapter 18, or George later); the Hebrews and Revelation trailers (held back for their flaws; The Big Picture is off on master); Joshua 2 (Gate 2).
- **Bible Cinema loading skeleton:** while an episode is looked up, `CinemaSkeleton` (`CinemaPlayer.tsx`, `.cinema.is-loading` in `drama.css`) draws the player's own layout with shimmering placeholders; the title and synopsis are text-shaped bars of the episode's real wording. Measured on Genesis 7: 436 vs 437 px at 1440 and 482 vs 482 px at 390, so the card doesn't jump when the episode arrives.

### Scripture Audio on Fish Drama 3: Hebrews 1–13 recorded and PUBLISHED (30 Nov 2026)

- **Owner:** added $1 of Fish API credit ("Credit added, go"), then "Yes, all of Hebrews" after hearing Hebrews 1.
- **Published:** all 13, in `drama/HEB-n.*` in Storage. The Reader plays them "read by Adrian" (checked on Hebrews 1 and 11). Together they run 53:46, from 2:25 (Hebrews 5) to 7:25 (Hebrews 11), at about −16.5 LUFS with peaks around −1.9 dB.
- **Transcripts** (`.data/cinema/tools/fish-asr.mts <id>`, Fish speech-to-text, paid from Fish API credit; reports in `.data/drama/<id>.fish-transcript.json`):
  - 98.7–100% match; every verse was spoken, and **no direction word was heard aloud** in any chapter.
  - The only differences are compound spellings: "fullgrown", "anyone", "lampstand", "showbread", "underfoot", "wellpleasing", "seashore", "onlyborn", "sheepskins", "goatskins".
- **Cost:** Fish API credit went from $1.00 to $0.28, so **$0.72**. About $0.40 of that was speech at the launch price and the rest the transcripts (each about $0.02–0.03; the balance updates late, so some showed $0). From 1 Dec 08:00 UTC speech costs 5× as much.
- **Recording:** record a chapter with `--local` first, transcribe it, then publish by running it again without `--local`. The second run reuses the cached parts, so it only remixes and uploads.

### Bible Cinema, Isaiah 41–45 (30 Nov 2026; owner: "generate Bible Cinema for chapter like 41 to 45. Like used all the credit that we have")

- **Account:** the app's ElevenLabs key now points to an account reading 32,659 of 40,000, renewing on the **26th** (this morning's read 37,828 and renewed on the 30th). The ledger got a new period from 2026-11-30T16:59:17Z with `renewDay` 26 and outside spend 32,659; the old ledger is in `ledger.before-isaiah-period.json`.
- **Script:** `plan_isa.py` → `src/content/cinema/isaiah-cinema.ts` (`ISAIAH_EPISODES`). Every verse is word for word.
  - **Voices:** the LORD (`the-lord@cinema`, divine treatment) speaks almost all of it; George narrates the frame and the prophet's own passages (42:10–13, the idol satire 44:9–20).
  - **New cast** (proposed, reusing portraits, so no painting): `support:idol-maker` ("The idol makers", Callum, `cast-babel-builders`; 41:6–7, 44:16–20) and `support:nations` ("The nations", Callum, `cast-hittites`; 43:9).
  - **Sound:** only cached music and sounds. Four uncached music cues (`mus-job-restoration`, `mus-job-hope`, `mus-job-debate`) were swapped for `mus-hos-hope`, `mus-psa-motif` and `mus-jer-motif`, so the credit went on voices.
- **Isaiah 41, 42, 43: recorded, verified and PUBLISHED (v1).**
  - **Render checks:** all 8 pass for each. Lengths are 5:28, 4:18 and 4:45, and `masking.py` shows every line clear.
  - **Transcripts:** checked in 30 s pieces: 99.4 / 99.4 / 96.5%. The differences are words split at piece boundaries, "Chapter 41" heard as figures, and 43:17's parenthesis (which the checker skips in the script but the voice reads).
  - **The two doubtful spots** (41:5 "the ends", 43:15 "the") were checked on the full mix with `check-window.mts`: every word heard, 9 credits.
  - **Cost:** about 4,937 for voices (1,777 + 831 + 1,218 measured, the balance lagging) plus about 250 for checks. The job cap was raised from 5,300 to 5,500 for the window checks.
- **Isaiah 44–45: NOT made.** The guard stopped 44 before its first line (job cap); the account then read 37,780 of 40,000, 220 above the floor. Run `.data/cinema/tools/tmp/isa-run.ps1` again after the 26 Dec renewal, once the job cap has been raised.

### Reading settings, redesigned (30 Nov 2026; owner: "make it really good… I like the Apple theme… I don't actually like the icon… redesign it, everything")

- **Look:** inset grouped lists, as in the iPhone's Settings (`SettingsDialog`, `.rs-*` in `shell.css`). A soft grey sheet (`#f2f2f4`); section titles above white rounded cards; rows with hairlines inset 16 px; no icons; iOS-proportioned switches (51×31) in the house pink; one column that scrolls.
- **Text section:** the verse preview sits in the card, with "Hebrews 11:1 · 20 px" under it. Under that, a stepped slider (small "A" to large "A", a tick per size, track filled in pink) replaced the six size buttons, and an iOS segmented control sets Line length. The preview's width shows the line length (72%, 86% or 100%).
- **Other sections:** Reading view; Listening (Follow along, Next chapter, Background music, with a note that the music is Scripture Audio only); Edition (installed edition with a pink check, More editions "Coming soon").
- **Phones:** a sheet rising from the bottom (92dvh, rounded top), whose body scrolls.
- **Old styles removed:** the old `.set-preview`, `.set-size`, `.set-view-option`, `.set-listen*`, `.set-edition-list`, `.set-row`/`.set-ic`/`.set-tx`/`.set-status` and their phone rules. The Keyboard shortcuts dialog keeps `.settings`, `.set-group` and `.kb-row`.
- **Checked** at 1440, 768 and 390: nothing overflows and every title stays on one line. The slider works by click and with the arrow keys.

### Reader bar: Language instead of Listen; Choose a passage restyled (30 Nov 2026)

- **Language menu:** the top bar's Listen button (the device voice for the whole chapter) was removed (owner: "We don't need that one"). Chapters without a recording still have the device-voice card in the listen area.
  - In its place is a Language `Select` (`LANGUAGES` in `Reader.tsx`). English is chosen; Español, Français, Português, Deutsch, Kiswahili, አማርኛ, Afaan Oromoo, العربية, 中文, हिन्दी and 한국어 show "Coming soon" and can't be chosen.
  - `SelectOption` gained an optional `disabled`, shown dimmed (`.select-opt.off`) and never chosen, by click or keyboard.
- **Choose a passage (computers, `.pp-*` in `shell.css`):** the same grouped style as Reading settings.
  - A white search field with a magnifier, a clear button and a pink Open button; under it the hint ("Opens John 3:16 · press Enter").
  - Two white cards of one height (`min(50vh, 460px)`), each scrolling inside. Books form a grouped list with sticky testament headers; the chosen book is pink with a check.
  - Chapters sit under the book's cover, name and "you were in chapter N", as soft grey round buttons; the current chapter is solid pink.
  - The old `.picker-cols` phone rules were removed. Phones keep their own book-then-chapter picker (`.pk-*`).
- **Checked** at 1440 and 1024: the bar stays on one row; nothing overflows.

### "Next chapter" plays on in Bible Cinema too (30 Nov 2026)

- **How it works:** `ListenModes` gets the Reader's next chapter and passes that chapter's episode to the Cinema player. When an episode ends with Next chapter on, the player checks that the next episode is published (its manifest). If it is, the Reader goes there and the episode starts (`requestAutoplay("cinema:<id>")`).
- **Development double-mount:** the signal is read a moment after mounting (`setTimeout 0`). Otherwise React's development double-mount used it up and then paused.
- **Checked:** Genesis 1's episode ending moved the Reader to Genesis 2, whose episode was playing 6 s in.

### Bible Cinema, Ruth 1–4 and Song of Solomon 1–8; new John cover (1 Dec 2026; owner: "gebereate new cover for John and generate bible cinema for the book of ruth and song of solomon")

- **John cover (1 xAI call):** the old one had lettering painted in, with a word missing ("I AM THE LIGHT THE WORLD"), plus "BOOK OF John"; it is kept in `assets/replaced/covers/JHN.webp` (and `thumb/`). The new one is John 21:7 at dawn on the Sea of Galilee: the risen Jesus (as `x-jesus`) by a charcoal fire with fish and bread, Peter wading ashore, the young John pointing from the boat, the net full of fish. No lettering. `FOCUS` has `JHN: "86% 50%"`, because the cards show less than half the picture's width and Jesus sits at the right. Checked in the Library at 1440 and 375.
- **Song of Solomon cover (1 xAI call, owner asked for one image):** the old one was a modern-looking cartoon couple; it is kept in `assets/replaced/covers/SNG.webp` (and `thumb/`). The new one is Song 2:8–12: the bride (as `cast-bride`) at a lattice window, the bridegroom (as `cast-beloved`, with a shepherd's staff) reaching up from a spring garden, turtledoves on the wall, a gazelle on the hill, terraced vineyards. No lettering. `FOCUS` has `SNG: "70% 50%"` (both stay in the card at 375).
- **Ruth cover (1 xAI call, owner: "new cover for ruth"):** the old one had lettering painted in, misspelled ("Ruth of Booaz"), and an embrace that isn't in the text; it is kept in `assets/replaced/covers/RUT.webp` (and `thumb/`). The new one is Ruth 1:16–22: Ruth holding Naomi's arm on the road up to Bethlehem (both as in their People portraits), Orpah walking away toward Moab, reapers in the barley below the town. No lettering. `FOCUS` has `RUT: "62% 50%"` (both stay in the card at 375).
- **Esther, Isaiah, Luke and Matthew covers (4 xAI calls, one each; owner: "new cover for Ester as well and Isaiah and luke and mattew"):** all four old ones had lettering painted in (Luke's misspelled, "Parable of Protithal Luke"); kept in `assets/replaced/covers/` (and `thumb/`). New: Esther 5:2, Esther reaching for the golden scepter held out by Ahasuerus (both as in their portraits), Haman watching from the shadows; Isaiah 40, the prophet calling out over the wilderness at dawn, a road with springs below, an eagle rising, Jerusalem far off; Luke 24, the road to Emmaus at sunset with Jesus (as `x-jesus`) and the two disciples; Matthew 2, the Magi kneeling at the door of a house in Bethlehem under the star, Mary (as her portrait) with the child. No lettering. `FOCUS`: `EST: "30% 50%"`, `ISA: "88% 50%"`, `LUK: "72% 50%"`, `MAT: "70% 50%"`; checked at 375.
- **Why 7 pictures for the John request:** the John cover was 1; the other 6 were portraits for the new Ruth and Song speakers (the rule that every Cinema speaker has a picture). The owner asked why; say beforehand when a request will also paint portraits.
- **Scripts:** `plan_rut.py` → `src/content/cinema/ruth-cinema.ts` (`RUTH_EPISODES`) and `plan_sng.py` → `song-cinema.ts` (`SONG_EPISODES`), both registered in `cinema/index.ts`; all 12 validate with 0 errors. Every verse word for word; only cached music and places (or free local beds such as `loc-kt-insects`), no new sounds.
  - **Ruth:** George narrates in the 1 Samuel style; Ruth (Alice), Naomi (Lily), Boaz (Roger) and the women of Bethlehem (Bella) from the Ruth trailer, plus new `support:reapers` (Will), `support:reaper-overseer` (Charlie), `support:near-kinsman` (Christopher) and `support:gate-elders` (Bill Adams).
  - **Song of Solomon:** no quotation marks in the WEB, but speaker headings (Beloved, Lover, Friends, Brothers). `plan_sng.py` reads them from `public/data/web/SNG.json` and gives each verse to that voice: the beloved = `support:the-beloved-bride` (Sarah), the lover = `support:the-beloved` (Eric), new `support:daughters-jerusalem` "The friends" (Jessica) and `support:her-brothers` (Charlie). Where a heading changes inside a verse (1:4, 5:1, 6:13, 8:5) the verse is split there. Unheaded passages follow the common reading: 3:1–5 and 8:1–4 the beloved, 3:6–11 the friends, 7:1–9 the lover. George reads only the title line and 1:1.
  - **`gen.py` additions (opt-in; existing books generate byte-identical output):** `parts` (a verse split between speakers; the pieces must make up the verse), `merge_whole` (a speaker's consecutive `whole` verses with the same direction become one line, up to 420 characters) and a module `GENRE`. The pre-change copy is `gen.before-parts.py`.
  - **Portraits (6 xAI calls):** `cast-reapers`, `cast-reaper-overseer`, `cast-near-kinsman`, `cast-gate-elders`, `cast-daughters-jerusalem`, `cast-her-brothers`; `noface.mts` reports 0 of 773 slots without a picture.
- **Credit:** the account first read 1,041 of 10,000 (renewing 31 Dec), then 6,284 at the batch start; the guard stopped after Ruth 1 (1,430 credits) at the floor. Moments later the account read **7,714 of 126,489, renewing 2027-01-01** (plan upgraded). The ledger was moved to that period (`periodStart` 2026-12-01T06:18:55Z, `periodLimit` 126,489, `renewDay` 1, outside spend 7,714; old copy `ledger.before-dec-upgrade.json`).
- **Engine estimate ignores the cache:** `npm run cinema -- <id> estimate` lists music and places even when they are cached (it does so for the published Isaiah 41). For the real cost, add the narration/dialogue rows and the transcript check: about 1,100–1,500 a Ruth chapter and 700–950 a Song chapter.
- **Jobs:** `ruth-cinema-2026-12` (cap raised 6,500 → 8,000) and `song-cinema-2026-12` (7,000 → 8,500), Gates 1, 3 and 4 in `approvals.json`. The caps stopped Ruth 4 and Song 8 once each, because the ledger books above the real cost.
- **All 12 PUBLISHED (v1, 1 Dec 2026; owner: "Okay, now I want you to push, publish, and commit everything").** Every render passes all 8 checks. Lengths: Ruth 3:51 / 3:54 / 2:57 / 3:56; Song 2:19 / 2:25 / 1:51 / 2:32 / 2:49 / 2:02 / 1:56 / 2:21. Transcripts 98.3–99.8%, no directions heard; `check.mts` shows every verse spoken (the differences are numbers as figures, "En Gedi", "Shulammite", "locked up", and "rose" heard for "roes").
- **Cost:** about 13,100 credits measured on the account for both books, transcript checks included (Ruth 1 1,430; then 7,714 → 19,429 for the rest). The account then read 19,429 of 126,489.
- **Scripture Audio for Ruth and Song (owner chose Drama 3 and to top up Fish API credit):** `RUT-1`…`RUT-4` and `SNG-1`…`SNG-8` in `dramas.ts`, written by `.data/cinema/tools/rut_sng_scripture.mts` (Adrian, `drama-3`, titles and scene chips from the Cinema episodes, two-word directions at the turns). `tests/dramas.test.ts` passes word for word (238). Recording runs through `fish-book.ps1` (log `.data/cinema/tools/tmp/rut-sng-fish.log`), which waits for API credit; Fish API credit was at zero on 1 Dec (Exodus waiting at chapter 32). **All 12 recorded and PUBLISHED (1 Dec 2026)** after the owner's top-up: transcripts 98.6–100%, no direction word heard aloud, every chapter in Storage (`drama-live.mts`).

### Bible Cinema and Scripture Audio, Esther 1–10 (1 Dec 2026; owner: "Do the same thing of the book of Esther")

- **Cinema scripts:** `plan_est.py` → `src/content/cinema/esther-cinema.ts` (`ESTHER_EPISODES`, registered in `cinema/index.ts`); all 10 validate with 0 errors. George narrates; Esther (Alice), Mordecai (Roger), King Ahasuerus (Bill Adams) and Haman (Callum) from the Esther trailer; new `support:memucan` (Christopher), `support:king-servants` (Charlie), `support:zeresh` (Sarah) and `support:harbonah` (Will). "Pur" and "Purim" (9:24, 9:26) stay in the narration.
- **Sounds:** every sound is already cached (checked with the new `.data/cinema/tools/cached.mts`, which lists the sounds in this computer's asset cache): the Daniel banquet, palace at night, doors, wine and bowing crowd; the Esther trailer's signet-and-couriers; lots, the city's cry, the crowd's shout, the scroll; the Esther theme with the Job and Hosea scores. The Esther pool also imports `DAN_1/2/3/5`, `CHRONICLES1_TRAILER` and `JOB_MORE_SOUNDS`.
- **Portraits (4 xAI calls, announced to the owner first):** `cast-memucan`, `cast-king-servants`, `cast-zeresh`, `cast-harbonah`.
- **Job `esther-cinema-2026-12`**, cap 15,000 (estimate about 12,700 for voices and checks), Gates 1 and 3 in `approvals.json`.
- **Scripture Audio:** `EST-1`…`EST-10` in `dramas.ts` (Adrian, Drama 3), written by `rut_sng_scripture.mts EST` (the writer now takes book names); word-for-word test passes (248). Recorded by `fish-book.ps1 -Book EST` (log `.data/cinema/tools/tmp/est-fish.log`). **All 10 PUBLISHED**: transcripts 98.8–100%, no direction word heard.
- **Cinema: all 10 PUBLISHED (v1, 1 Dec 2026).** Every render passes all 8 checks; lengths 4:10 / 4:41 / 3:26 / 3:05 / 2:51 / 2:38 / 2:02 / 3:56 / 5:57 / 0:43. `check.mts` shows every verse spoken: the low scores for Esther 1 (88.5%), 2 (95.9%) and 9 (95.5%) are the WEB's parentheses (1:1, 1:13–14, 1:20, 2:12, 9:1), which the checker skips in the script but the voice reads; the rest are numbers as figures.
- **Docker ate the ports:** the first batch failed on 8 requests with `fetch failed` / `connect EADDRINUSE`, because Docker Desktop's `com.docker.backend` held about 45,000 half-closed TCP connections. With the owner's OK Docker Desktop was restarted (354 connections afterwards) and the batch rerun. The 8 entries stay `uncertain` in the ledger (1,580 at estimate). If a paid run fails with `fetch failed`, count connections first: `(Get-NetTCPConnection | Group-Object OwningProcess | Sort-Object Count -Descending | Select-Object -First 3)`.
- **Cost:** the account went 19,429 → 33,318 for Esther, about 13,900 with checks (estimate about 12,700); the job cap was raised 15,000 → 18,000. The account then read 33,318 of 126,489.

### Phone notifications (web push) (1 Dec 2026; owner: "how do i add phone notifection when there is new update or new teaching or podcast", then "Yes, build it")

- **How it works:** Profile → NOTIFICATIONS has a switch (bell tile) and, once on, three topics: New teachings, New podcasts, App updates (`src/lib/push.ts`, `Notifications` in `Profile.tsx`). Turning it on asks permission from the tap itself (iPhone only allows that), subscribes the service worker with `VITE_VAPID_PUBLIC_KEY`, and stores the device through `push_subscribe()`. Topics are remembered on the device and saved with the subscription.
- **They are system notifications** (the phone's notification shade and lock screen, the desktop's notification centre), shown even when the app is closed; the owner first thought they were in-app.
- **Where it works:** any secure page: the published https site, or `localhost` on this computer. The dev server registers a push-only worker, `public/sw-push.js` (production's `sw.js` loads the same file with `importScripts`), so `http://localhost:5173/me` works; the Wi-Fi address (`192.168.…`) is not secure, and Profile then shows a plain "Not available on this address" row with what to open instead (the owner saw a disabled switch there and thought it was stuck). Turning on gives up after 10 s with a message instead of hanging. On iPhone it needs the app added to the Home Screen (iOS 16.4+); the note says so. A blocked permission shows how to allow it.
- **Service worker** (`public/sw.js`): `push` shows the notification (`{ title, body, url, tag }`, icon `/icons/icon-192.png`, Android badge `/icons/badge-96.png`, a white open book drawn with PIL); `notificationclick` focuses an open window and moves it to `url`, or opens one.
- **Database:** `supabase/migrations/20261204000000_push_notifications.sql`, **applied to production on 1 Dec 2026** with the owner's approval ("yes, I wanted to push and merge to the production database"; `npm run db:migrate`). Before that the send command failed with PGRST205 (table not found). Checked afterwards: the send command reads it (0 devices), and a signed-out visitor is refused writing and reading (401 / 42501). Rollback `supabase/rollback/20261204000000_push_notifications.down.sql`. Table `push_subscriptions` (endpoint, user, keys, topics); nobody writes it directly; `push_subscribe` / `push_unsubscribe` are for signed-in people and guests only; a device used by another account takes its row over; at most 10 devices per account; a person may read only their own rows.
- **Sending:** `npm run push -- --teaching <id>` (title and subtitle from `teachings.ts`, opens Teachings) or `npm run push -- --topic podcasts|updates|teachings --title "…" --body "…" --url "/…"`; `--dry` counts devices only. It runs on this computer with `SUPABASE_SECRET_KEY` and `VAPID_PRIVATE_KEY`, removes addresses the push service reports gone (404/410), and prints counts only. Send it after the new build is live on Render.
- **Keys:** `npm run push -- --keys` generated `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (set to `https://bible-study.onrender.com`; change it to the real address) into `.env.local`, values never shown. Render needs `VITE_VAPID_PUBLIC_KEY` (in `render.yaml`); the private key stays on this computer. Keep the pair: a new pair makes every existing subscription invalid.
- **Dependency:** `web-push` 3.6.7 (dev; 4.0.0 was only weeks old), `@types/web-push` 3.6.4.
- **Tested on a local stack:** `node scripts/push-test.mjs <api> <publishable> <secret>` 17/17 (signed-out refused, own rows only, no direct writes, topic and https checks, takeover, 10-device limit, sender reads by topic, rollback then re-apply). `node scripts/push-e2e.mjs <app> <api> <publishable> <secret>` 14/14 with a production build in headless Edge at 390: the switch subscribes, a real push through Edge's push service arrives and the service worker shows "New teaching: Test" with its URL, a topic turned off isn't sent, turning off removes the device and the browser subscription, no page errors. The dev-server path was tested the same way (dev server on 5178 against the local stack): 14/14. Not tried on a real iPhone or Android phone (they need the https site). **Restart `npm run dev` after adding the VAPID keys**: Vite reads `.env.local` only at start.

### Speed, the stuck switch, and System check (1 Dec 2026; owner: "Still the turning on not work… it says turning on and it's stuck… it becomes so slow… Create like a new section that basically tests everything for us. even the desktop")

- **Why it was slow:** the main script had grown to **4.6 MB**, because every Bible Cinema script (2.5 MB of source) and every Scripture Audio chapter (1.2 MB) were bundled into it and loaded on every page.
  - `src/lib/listenData.ts` now loads `content/dramas` and `content/cinema` on demand (their own files, 1.1 and 1.9 MB) when the Reader opens; the Reader shows `ListenSkeleton` (in `ListenModes.tsx`) meanwhile. `ListenModes` takes the loaded `data`.
  - Every page except Home is a lazy route (`App.tsx`); `Shell` wraps the outlet in `Suspense` with a page-shaped `PageLoading`.
  - **Result:** the main script is 527 kB (from 4.6 MB). e2e 51/51 unchanged.
  - Keep it that way: don't import `@/content/dramas` or `@/content/cinema` from anything the main script loads; use `useListenData()` / `loadListenData()`.
- **The stuck "Turning on…":** turning on now goes through four named steps, each with a time limit and a plain message shown under the switch: permission (after 4 s: "look for the bell or lock icon at the left of the address bar"; Chrome and Edge often show only that icon, and the request waits until it is answered; gives up after 90 s), the service worker (10 s), the browser's push service (20 s; Brave's refusal gets its own advice), saving (15 s). Before, a pending permission request left it on "Turning on…" for ever.
- **System check** (`/check`, `src/pages/Check.tsx`, styles `.ck-*` in `shell.css`; linked from Profile → SETTINGS): 15 checks from the device that opens it, phone or computer — device and browser, secure address, page load and script size, the listening data, the app server (`/api/health`, which now also reports `notifications`), account (waits up to 8 s for the guest sign-in on a first visit), database, Bible text, pictures, MP3 playback, Scripture Audio, Bible Cinema and the newest teaching (range requests, nothing paid), notifications (permission, worker, subscription), and saving on the device. Each shows passed / note / failed (charcoal / grey / pink) with its time; "Run again" and "Copy report" (a text summary to paste into the chat).
  - **"Send me a test notification":** `POST /api/push/test` (`server/push.ts`, on the dev server and the hosted one) checks the caller's Supabase token, sends one notification to that person's own devices only (5 a minute), and answers counts. The server needs `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` too (added to `render.yaml`); `web-push` moved to `dependencies`.
  - The top bar's breadcrumb now names Profile, System check and the usage dashboard (it said "Overview").
- **Tested for real on the dev server against production** (Edge, notifications allowed): turned on, 15 checks (14 passed; Bible Cinema slow at 4.5 s), the test button answered "Sent to 1 device" and the worker showed the notification. The test's push row (an anonymous guest's) was then deleted from production; the table is empty again. At 390 nothing overflows. In the app's built-in browser notifications are blocked (it denies them), which System check reports correctly.
- **System check is admins only; home-screen installs (owner, 5 Dec 2026: "how many people added it to their home screen… this system check should be only visible for the admin… my email"):**
  - **Gate:** `/check` asks `is_admin()` and otherwise shows "Admins only" (like `/admin`); with the cloud off it opens only on the dev server. Profile shows an **ADMIN** group (System check and Usage dashboard together) only when `usage.role === "admin"`, the computer's account menu lists both for admins, and the notifications note no longer points to System check. **Usage dashboard redesigned** (owner: "not responsive… it doesn't have a style… redesign it, everything"): no tables any more (`Admin.tsx`, `.adm-*` in `pages.css`). A dark "today" card with four stats (accounts, Study Guide, listening, pictures); "Last 14 days" as a bar chart (today pink) over one row per day with icon chips; "What people use" and "Most visited pages" as ranked lists with bars; "People this week" as rows with a face, email, last seen, use chips and the plan `Select`, with an Accounts / Everyone switch instead of the native checkbox; plans as cards with labelled fields and a charcoal Save. A System check button sits beside Refresh. Checked at 360, 390, 768 and 1440 with sample data (nothing spills sideways).
  - **Install count:** `src/lib/installs.ts` (`trackInstalls()` in `main.tsx`) records a device when the app opens as an installed app (`display-mode: standalone` / `navigator.standalone`), and when the browser fires `appinstalled`, at most once a day, with a random device id it keeps (`bible-study.device`). The top of System check shows Devices, People, New this week, Opened this week and the platforms (`admin_app_installs()`). On iPhone the home-screen app has its own storage, so it counts as its own device (and its own guest account).
  - **Database:** `supabase/migrations/20261210000000_app_installs.sql` (table `app_installs`, never read or written directly; `record_app_install(device, platform, source)` for signed-in people and guests, at most 10 devices per account; `admin_app_installs()` for admins). Rollback `supabase/rollback/20261210000000_app_installs.down.sql`. Local-stack test `scripts/app-installs-test.mjs` (16 checks), **not run yet** (Docker off, 3.5 GB free). **Applied to production on 5 Dec 2026 with the owner's approval** ("Apply the install migration… and push"; `db-migrate.mjs --expect`); checked read-only afterwards: RLS on, `authenticated` can't read the table, signed-out visitors are refused both functions (401 / 42501). Before it is applied anywhere, System check says "The database doesn't have the install count yet".
  - **Admin role:** the owner's account was made the one admin in production on 5 Dec 2026 (owner's approval; a one-off update of `profiles.role`, not in any migration, since the repository is public). Before that no account was an admin, so System check was hidden from the owner too.

### Bible Cinema and Scripture Audio, Proverbs 1–31 (2 Dec 2026; owner: "for the proverb, I want you to generate both the scriptural audio and Bible Cinema")

- **Cinema scripts:** `plan_pro.py` → `src/content/cinema/proverbs-cinema.ts` (`PROVERBS_EPISODES`, genre `wisdom`), registered in `cinema/index.ts`; all 31 validate with 0 errors. Proverbs is teaching, not story, so a new `prose` option in `gen.py` gives a range's plain text to a speaker (opt-in; Samuel, Ruth, Song and Esther generate byte-identical output): Solomon (`solomon@cinema`) speaks the teaching, George reads only the headings (1:1, 25:1, 30:1, 31:1), Agur his chapter, King Lemuel's mother chapter 31. Quoted speakers: Wisdom (`support:wisdom`, 1:22–33, 8:4–36, 9:4–6), the sinners (1:11–14), the adulteress (7:14–20), Folly (9:16–17), Agur (30:2), the husband (31:29). The small asides inside sayings ("Don't say, ‘I will pay back evil’") stay with the teacher (role `None`). `dramatic=False`, so no Scripture words are dropped as speech tags.
- **New voices (proposed) and portraits (6 xAI calls, announced first):** `support:sinners` (Callum), `support:adulteress` (Laura), `support:folly` (Jessica), `support:agur` (Bill), `support:lemuel-mother` (Matilda), `support:noble-husband` (Will).
- **Sounds:** all cached (checked with `cached.mts`).
- **Cost:** estimate about 35,300 for voices and checks (Esther ran about 9% over its estimate). Owner chose "Cap 40,000, all 31" (job `proverbs-cinema-2026-12`, Gates 1 and 3 in `approvals.json`). The account read 33,620 of 126,489 before the run.
- **Cinema: all 31 PUBLISHED (v1, 2 Dec 2026; owner: "Yes, publish all"; Gate 4 in `approvals.json`; Proverbs 7's first upload hit ECONNRESET and was retried):** all 31 rendered, every one passes all 8 checks; transcripts 99.1–99.8% (Proverbs 31's check, refused at the cap because the guard reserves at list price, was run in 30 s pieces with `verify-chunks.mts`: 99.3%). `check.mts`: every verse spoken; the differences are numbers, compounds ("doorposts", "hotheaded") and soundalikes ("game" for "gain"); 31:13 checked on the full mix with `check-window.mts`: every word heard. **Cost: 38,713 credits measured** (account 33,620 → 72,333 of 126,489; 54,156 left, renews 1 Jan).
- **Scripture Audio: all 31 PUBLISHED (2 Dec 2026).** `PRO-1`…`PRO-31` in `dramas.ts` (Adrian), written by `rut_sng_scripture.mts PRO` (now with a `FREE` set): Drama 3 with directions for the speeches (1–9, 30, 31), the free model for the sayings (10–29), per the owner's rule. Word-for-word test passes (279). Transcripts 99.4–100%, no direction word heard.

### Scripture Audio: Genesis finished, Exodus recording (30 Nov 2026)

- **Genesis 1–50: all PUBLISHED** (4 h 37 min). Four chapters were held and then checked by hand:
  - Genesis 36: name spellings only ("Ada" for Adah, "Basmath" for Basemath), no word missing or added.
  - Genesis 24, 31 and 41: over 10 minutes, the limit for one Fish transcription. `fish-asr.mts` now sends long recordings in pieces of about 5 minutes; they then read 99.1%, 99.7% and 99.5%.
  - A dropped connection (`ECONNRESET`) on one check was simply retried.
- **Cost of Genesis:** about $3.50 of Fish API credit ($2 speech at the launch price, $1.50 transcripts). $1.78 was left.
- **Exodus 1–40** (owner: "if we finish and then if we still have a credit, you have to move to the second one"): written by `.data/cinema/tools/exo_scripture.mts`. Exodus has no Cinema episodes, so its titles, synopses, scene chips and directions are all in its `M` table. Adrian, `drama-3`, 162,214 bytes; `tests/dramas.test.ts` passes (226).
  - **Recording:** `fish-book.ps1 -Book EXO -From 1 -To 40` (log `.data/cinema/tools/tmp/exo-fish.log`). It publishes each chapter that checks out and waits for credit when it runs short.
- **Exodus 1–40: all PUBLISHED (1 Dec 2026).** 26–30 were first held only because their transcript check couldn't run while Fish API credit was at zero, and 31's recording failed then; rerun after the owner's top-up: 99.3–100%, no direction word heard. Every chapter of Exodus is in Storage.
  - **Cost:** about $1.70 of speech at the launch price (until 1 Dec 08:00 UTC; about $8.50 after) plus about $1.20 of transcripts. $1.78 covers roughly 25 chapters.

### Teachings: the first two (30 Nov 2026; owner: "work on the teaching… create one teaching, generate maybe an audio… one more teaching… generate really good image")

- **The two teachings** (`TEACHINGS` in `src/content/teachings.ts`; the talks themselves in `src/content/teachings-text.json`):
  - **"Do Not Be Afraid":** Isaiah 43:1–3 and 41:8–10, 3:52.
  - **"Sure of What We Cannot See":** Hebrews 11:1–16 and 12:1–2, 3:55. It links to the plan `hebrews-11`.
  - Each is authored teaching. Its notice says "read by an AI voice… everything else is teaching, not Scripture"; the speaker is "The teacher", `aiVoice: true`.
  - Every quotation is the WEB word for word. `tests/plan-covers.test.ts` checks that, along with each teaching's picture, thumbnail, recording, waveform, notice, questions and plan.
- **Audio:** `scripts/teaching-make.mts <id> [--local]`.
  - **Voice:** Fish's free model (`s2.1-pro-free`, no cost) in the voice "calm storyteller male" (`e686ae649ee44f219a108aacba206c1a`). That was the owner's runner-up narrator and is deliberately not a Scripture narrator.
  - **Mix:** one request per paragraph (cached in `.data/teach-parts/`), the Scripture Audio opening sound under the first words, 0.7 s between paragraphs, −16 LUFS. Measured: −17.0 and −16.9 LUFS, peaks −1.8 dB.
  - **Waveform:** 60 bars from the RMS of each slice.
  - **Storage:** uploaded as `teachings/<id>.mp3` and served by `GET /api/teaching/<id>.mp3` (`server/drama.ts`, with seeking).
  - **Transcripts, checked locally for free** (owner OK'd the download of Whisper `base.en`, 141 MB, into the Hugging Face cache): `.data/cinema/tools/whisper-check.py teaching <id>` decodes with FFmpeg (the installed PyAV doesn't match faster-whisper's own reader) and compares word by word. "Sure of What We Cannot See" 100% (700 words); "Do Not Be Afraid" 99.9% ("chapters" heard as "chapter"). Set `PYTHONIOENCODING=utf-8` on Windows, or printing the differences fails. Fish's paid checker answered 402 (no API credit).
- **Pictures:** 2 xAI calls (`TE()` briefs in `scripts/paint-missing.mjs`, kind `teachings` → `public/teachings/<id>.webp` + `thumb/`). Exiles wading a river at dawn under breaking light; Abraham under the stars with Sarah at the tent door and a faint city on the horizon. Sarah looks younger than she should.
- **Cards** (`src/components/Teachings.tsx`, `.tc-*` at the end of `plans2.css`), built on the layout preview the owner liked:
  - **Layout:** the painting with a pink "Teaching" chip; title, a two-line summary, then passage (opens the Reader), length and plan chips on one row.
  - **Player:** pink play button, the real waveform (click to seek, arrow keys), and the time. Only one teaching plays at a time.
  - **Below the player:** two halves, "Questions" and "Read along" (the talk in the reading serif), then the notice.
  - **Grid** (owner: "make it smaller… 3 in a row"): three equal columns at 1440 (407 × 486 px), two from 1100 px down, one below 640 px. Smaller title (17 px), chips, play button (38 px) and waveform. Siblings are the same height with players aligned; on phones the waveform thins so the time fits. Checked at 1440, 1024, 390 and 360.
- **Card refinements (owner: "if the paragraph is longer… use …", passages "show 2… plus more", "question and reading along… stretched the card", images "not clear"):**
  - **Summary:** one line with an ellipsis; the full text shows on hover.
  - **Passages:** one row of at most two chips, then "+N more" (the rest on hover). The length moved into the player's time; the plan link was dropped from the card (`planId` stays in the data).
  - **Audio only** (owner: "for the teaching, it should be like only audio… I don't actually want to open different side"). The Questions and Read along buttons and their panel were removed, and the `questions` were taken out of the data. The talk text stays in `teachings-text.json`: the recording is made from it and the test checks its quotations. The card is the picture, title, one-line summary, passages and the player, then the notice (two lines). It measures 427 × 407 px at 1440 and 400 px tall at 390, with both cards aligned.
  - **Why the pictures looked soft:** the painter enlarged xAI's 1280 × 720 to 1600 at quality 78; the card loaded the 640 px thumbnail, cropped 16:9 to 16:8 (a 12% zoom), zoomed another 4% while playing, and darkened two-thirds of it.
    - **The painter now:** teachings are kept at their own 1280 px (never enlarged), quality 88, with an 800 px thumbnail at quality 82, both scaled with lanczos. Other kinds are unchanged.
    - **Re-encoded:** both pictures were re-encoded from `assets/generated/`, with no new calls.
    - **The card now:** the picture at 16:9 (no crop) with `srcset` 800w/1280w and sizes matching the grid, no zoom, and a light fade only behind the chip.
- **Two more teachings (owner: "Want to add more teaching. The card… at least it should be 4"), four in all:**
  - **"The LORD Is My Shepherd":** Psalm 23, 3:13. Local word check 99.5% ("best known" joined, "honoured" spelled the American way).
  - **"While He Was Still Far Off":** Luke 15:11–32, 3:18. Whole-file check 98.1%. Checked paragraph by paragraph (`tmp/para-check.py`, each cached piece on its own), every word was spoken; the rest are sound-alikes ("bred", "his mind" for "is mine"), spellings and numbers. Whole-file checks of long audio with `base.en` add false differences, so check by paragraph when in doubt. "For Jesus' first listeners" sounded like "Jesus' our"; it was reworded to "For the people listening to Jesus" and re-recorded (free).
  - **Pictures:** 2 xAI calls, saved at 1280 px quality 88 by the new painter settings. The young shepherd carrying a lamb through a dark ravine toward still water; the father embracing his ragged son on the road, servants with robe and sandals, the elder brother watching far off.
  - **The quotations:** all 12 are the WEB word for word (the test checks them).
  - **Grid:** four columns at 1280 px and up (303 × 383 at 1440), three from 1024 (272 × 366), two from 641 (347 × 393), one below (358 × 400). Rows are equal height; nothing overflows at any of them.
- **A fifth teaching on Gemini TTS (owner: "this time we want to use different voice… Google Gemini… really good voice control"):** "Jesus Wept" (John 11:17–44, 3:47).
  - **Voice and setup:** `gemini-3.8-flash-tts` through the REST Interactions API (`POST https://generativelanguage.googleapis.com/v1beta/interactions`, header `x-goog-api-key`, the key `GEMINI_API_KEY` from `.env.local`; no SDK installed). The voice is the prebuilt **Alnilam** ("firm, direct, commanding"); **Algenib** ("gravelly, dramatic narration") is the alternative.
  - **The text:** in `teachings-text.json` a Gemini paragraph is `{ style, text }`. The style goes to `speech_metadata.style` ("aching, slow", "hushed, reverent", "commanding and powerful, then awed"…); the text holds inline tags (`<short pause>`, `<long pause>`, `<breath>`) that are performed, not read (checked: 0.46 s and 1.3 s pauses, no tag heard).
  - **How it's recorded:** `teaching-make.mts` lists Gemini teachings in `GEMINI` (id → voice) and caches each paragraph as `.data/teach-parts/g-*.wav`. `teachings.ts` (`textOf`) and `whisper-check.py` strip the tags.
  - **Cost:** 5,404 Gemini audio output tokens for the whole teaching.
  - **Measured:** loudness range 6.2 LU against about 4 for the free Fish voice, so the delivery varies more; −16.2 LUFS, peaks −1.5 dB.
  - **Word check:** 99.0%. The only "missing" words were the title, which the whole-file check skipped after the opening music; checked on its own, it is there at −17.4 LUFS.
  - **Picture:** Jesus calling at the open tomb, Lazarus stepping out in grave wrappings, Martha, Mary and the mourners in awe (1 xAI call). 10 quotations, all WEB word for word.
- **Filter bar on Teachings and Podcasts** (owner: "filtering section should be everywhere, like inside the plan, teaching, and podcast"): `ShelfFilters.tsx`, built from the Plans pieces (`.pl-filters`, `.pl-seg`, `Select`, `.pl-status`, `.nf-clear`).
  - **Controls:** a testament switch (All · Old Testament · New Testament, with counts; "All · Old · New" on phones), a Book `Select` listing the teachings' books, and the status line "5 teachings" / "2 of 5 teachings · Old Testament" with Clear filters.
  - **When nothing matches:** an empty result offers "Show all teachings".
  - **Podcasts** shows the same bar with 0 episodes and the book menu disabled until episodes exist.
  - **Checked** at 1440 and 390.
- **Newest first, with a New badge (owner: "Always the new generator should come at the top… top right corner… a badge called new… always the latest one new"):** `published` is now an ISO date and time (each teaching's real recording time; "Do Not Be Afraid" kept before "Sure of What We Cannot See", which was rebuilt in the same minute). `TeachingList` sorts by it, newest first, and only the newest gets the dark-glass "NEW" badge (white letters, pink dot; owner: "make the glassy look dark") at the top right of its picture (`.tc-new`). A test requires every time to be valid and unique, so there is always exactly one newest. **Give every new teaching the time it is published.**
- **"The Kingdom That Will Never Fall" (Daniel 2), from the owner's production brief (30 Nov 2026):** Gemini `gemini-3.8-flash-tts`, voice **Sadaltager** ("knowledgeable and steady"), 7 sections with the brief's own styles and words (`teachings-text.json`).
  - **How it was made:** the REST Interactions API with `response_format { type: "audio", mime_type: "audio/wav", sample_rate: 24000 }`; the brief named `@google/genai`, which isn't installed (same API). An opening sample came first.
  - **Gemini's free tier allows 10 TTS requests a day:** section 1 was made, then 429; the owner turned billing on and sections 2–7 followed. Gemini reported 6,553 audio output tokens for sections 2–7 (section 1's count was lost to the 429 run).
  - **Mastering** (`POLISH` in `teaching-make.mts`, this teaching only): 15/40 ms fades per section; each section moved 60% toward the median loudness (they came in at −16.7 to −19.5 LUFS); the Scripture Audio opening at 0.32 under the first words; a two-pass linear loudnorm; 192 kbps.
  - **Measured:** 4:56.9, −16.5 LUFS, true peak −1.7 dBTP, LRA 4.6 LU, 134 words/min overall and 151 while speaking. The largest sample jumps are consonant bursts inside loud speech in Gemini's own audio, not clicks at joins.
  - **Words:** the whole file read 98.6%. Checked section by section and over wider windows (one "Daniel chapter eight" needed a 5 s window), every word is spoken.
  - **Scripture:** no direct quotations, only paraphrase. Every claim checked against the WEB (Dan 1:1–2; 2:17–19, 2:31–45, 2:38 head of gold, 2:41–43 divided kingdom, 2:44; 7:13–14; 8:20–21; Luke 1:32–33; Heb 12:28).
  - **Art:** first reused the app's Daniel 2 painting `/scenes/great-statue.webp`. The owner asked for a proper one, so it was repainted (1 xAI call): the statue bursting as the stone strikes its feet, the mountain rising, Nebuchadnezzar (as in his portrait) and a young Daniel on a Babylon terrace. The reused copy is kept in `assets/replaced/teachings/`.
  - **Data:** `Teaching` gained optional `subtitle`, `category` and `production { provider, model, voice, version }`. The notice reads "explains and paraphrases Scripture (WEB) without quoting it". There are 8 refs, so the card shows two and "+6 more".
  - **Existing teachings unchanged:** their five entries are byte-identical (checked against a copy), and their recordings and pictures weren't touched.
  - **The MP3 for the owner:** `deliverables/The Kingdom That Will Never Fall.mp3` (git-ignored).
  - **Card fix:** the passage chips now shorten with "…" and "+N more" always shows in full (it was clipped).
- **"Sin Is Crouching at the Door"** (Genesis 4, made by the owner in ElevenLabs, `eleven_v4`, voice "Robera"; added 1 Dec 2026, owner: "It's already made… add it… give it a title… generate image for it").
  - **Import:** `scripts/teaching-import.mts <id> <file>`, for teachings recorded elsewhere. It keeps the original (`.data/teach/<id>.original.mp3`); levels a copy (gain, then a gentle true-peak limiter, then a two-pass linear loudnorm, 192 kbps); measures the waveform; and uploads. `--intro` lays the Scripture Audio opening sound under the start (0.32, fading from 4 s over 2.5 s, the voice entering at 1.8 s), as in the other teachings.
  - **Levelled:** −24 LUFS, LRA 6.6, −2.9 dBTP → −16.1 LUFS, LRA 5.1, −1.5 dBTP. 4:24.
  - **Opening sound added (owner: "it doesn't have like opening sound effect"):** re-imported with `--intro` and re-uploaded as version 2: 4:26 (265.9 s), −16.1 LUFS, LRA 5, −1.6 dBTP; `seconds` and `peaks` updated. The player now asks for `/api/teaching/<id>.mp3?v=<seconds>`, because the browser keeps a teaching for a day; the dev server picks up a new upload within 5 minutes.
  - **Text:** the owner's transcript with its `[style]` tags removed (48 paragraphs, 727 words). The local word check reads 99.6% ("and"/"in" twice, "First" as "1").
  - **Scripture** is paraphrased, not quoted: Gen 4:7 is said as "sin is crouching at the door… you must rule over it", where the WEB reads "crouches… you are to rule over it". The notice says so. Refs: Gen 4:1–16, 3:1–6, 4:7, Jas 1:14–15, 1 Cor 10:13, Rom 6:12–14.
  - **Picture** (1 xAI call): Cain on his doorstep at dusk, a lion-shaped shadow crouching on the wall beside him, Abel with his flock far off, a shaft of light toward Cain.
  - **On the page:** it is the newest, so it shows first with the New badge. 7 teachings: 4 Old Testament, 3 New.
  - **Cleaned recording (1 Dec 2026, owner: the first take "feels like I just record using my phone"):** the owner ran it through Adobe Podcast (Enhance Speech v2) and gave the result. Re-imported with `--intro` as version 3: 4:26, −16.2 LUFS, LRA 3.6, −1.7 dBTP (the file came in at −21.5 LUFS, 64 kbps mono). The un-enhanced original is kept in `.data/teach/sin-at-the-door.original-unenhanced.mp3`. Word check 99.6%.
- **"Do Not Awaken Love" (Song of Solomon 2:7 and Solomon's life; 1 Dec 2026, owner's ElevenLabs recording, voice "Robera 2", cleaned in Adobe Podcast):**
  - **Import:** `teaching-import.mts do-not-awaken-love <file> --intro`: 6:13 (373 s), −21.3 → −16.2 LUFS, LRA 3.6, −1.7 dBTP. The owner's transcript is in `.data/teach/do-not-awaken-love.raw.txt`; `teachings-text.json` has it without the `[style]` tags (72 paragraphs, 975 words).
  - **Words:** local check 99.3%. The voice says "Proverbs four, verse twenty-three" and "Proverbs twenty-one, verse nineteen" without the "chapter" in the script (3 of the 7 differences); the rest are "1st" for "first" and small words.
  - **Scripture:** checked against the WEB. Song 2:7/3:5/8:4 is close to the WEB ("that you not stir up, nor awaken love, until it so desires"); Proverbs 21:19 is word for word; Ecclesiastes 1:2, 1 Kings 11:3–4, Deuteronomy 17:17 and 1 Corinthians 13:4 are close. The quotations aren't in “…” marks, so the quotation test doesn't apply; the notice says "quotes and paraphrases". 13 refs, so the card shows two and "+11 more".
  - **Picture** (1 xAI call, `TE()` brief): the aged Solomon (his portrait, older) on a palace terrace at dusk, smoke from the high places on the hills (1 Kings 11:7), and below a closed garden gate with lilies and two resting roe deer (Song 2:7). No lettering.
  - **On the page:** newest, so it shows first with the New badge; 8 teachings. Checked at 1440 (all cards 382 tall, pictures load) and 375 (nothing spills).
- **Robera's own teachings are credited to Robera (owner, 1 Dec 2026: "Those are mine… my voice"):** Sin at the Door and Do Not Awaken Love have speaker `{ name: "Robera", role: "Teacher" }` (no `aiVoice`) and notices beginning "Taught by Robera." The test now asks an AI-voiced teaching to say "AI voice" and any other to name its speakers. The Teachings line under the title no longer says "read by an AI voice".
- **Two more of Robera's teachings (1 Dec 2026, owner: "here is new teaching"; raw ElevenLabs files, voice "Robera 2", not cleaned in Adobe Podcast):**
  - **"The Sword Before the Battle"** (7:18): why we keep falling into the same sin; Psalm 119:9–11, Proverbs 7, Proverbs 4:23, Ephesians 6:10–17, Matthew 4:1–11, Psalm 1:2, James 1:22. Picture: Jesus in the wilderness at dawn refusing the hooded tempter beside the loaf-shaped stones.
  - **"Hidden in My Heart"** (5:53): Psalm 119:9–11 and 119:105, Proverbs 4:23. Picture: a young man on a dark mountain path at night, a lamp lighting the next steps and the drop beside them. It is the newest (New badge).
  - **Text:** no transcript came with them, so `teachings-text.json` holds the local Whisper (`base.en`) transcript, sentence by sentence (raw in `.data/teach/<id>.raw.txt`). Psalm 119:9 and 119:11 are word for word in the WEB; the rest is paraphrase.
  - **Import:** `--intro`, −27.5/−28.5 → −16.1 LUFS, −1.6 dBTP; uploaded. 2 xAI calls (`TE()` briefs), 1 picture each.
- **"The Pleasure and the Price" (1 Dec 2026, owner: "add this teaching"; Robera's raw ElevenLabs file, voice "Robera 2"):** Proverbs 7 and the prodigal son (Luke 15), Proverbs 4:5–7, Hebrews 11:24–26; 7:57, −29.5 → −16.3 LUFS, `--intro`, uploaded. Text from the local Whisper transcript (77 paragraphs, raw in `.data/teach/the-pleasure-and-the-price.raw.txt`). Picture (1 xAI call): the young man hesitating at a red-lit doorway in a dusk street, and on the road beyond the city wall the father running to his ragged son. It is the newest (New badge); 11 teachings.
- **Every teaching has a closing (2 Dec 2026, owner: "all of the teaching should have a closing… fade in fade out music"):** `scripts/teaching-outro.mts <id>` lays the Scripture Audio pad (`public/sounds/scripture-bed.mp3`, local, free) under the end: it fades in 1 s before "Thank you for joining this Bible teaching…" (or the last paragraph, at most the last 25 s), sits about 14 LU under the voice, rises 6 dB after the last word and fades out over 5 s; each recording is 8 s longer. Where the closing begins comes from local Whisper word timestamps (`.data/cinema/tools/outro-times.py`). It always starts from `.data/teach/<id>.pre-outro.mp3`, so running it again never stacks closings. All 11 re-uploaded (−16.2 to −16.3 LUFS, peaks −1.6/−1.7 dBTP); `seconds` and `peaks` updated, so the player's `?v=` changes and browsers fetch the new file. **For a new teaching: import it, then run `teaching-outro.mts` on it.**
- **Three more of Robera's teachings (5 Dec 2026, owner: "Those are the new teaching, four of them"; raw ElevenLabs files, voice "Robera 2"):** imported with `--intro`, then `teaching-outro.mts`; text from the local Whisper transcript (raw in `.data/teach/<id>.raw.txt`; Whisper's "Less darkness", "heaven" for *hevel* and "direct our parts" were corrected); all three quote and paraphrase the WEB.
  - **"While It Is Still Day"** (6:54, Ecclesiastes 12:1; James 4:14, John 12:35–36, Isaiah 55:6–7, Luke 15, Hebrews 3:15, 2 Corinthians 6:2): return to God now. Word check 99.8%. Picture: a young man turning back up a hillside road at sunset, an old man by the well with a broken pitcher (Eccl 12:6).
  - **"Chasing the Wind"** (9:35, Ecclesiastes 1:2 and 2:10–11; John 14:27, Revelation 3:20, Matthew 6:33): Solomon's "vanity" and the peace the world can't give. Word check 99.9%. Picture: Solomon among his riches, incense smoke streaming from his open hand into the wind.
  - **"What Pleases the Lord"** (12:31, Ephesians 5:8–10; 1 Corinthians 10:23, 1 Samuel 30, Proverbs 3:5–6, Romans 12:2): from "is this a sin?" to "does this honor my Savior?". Word check 99.7%. It is the newest (New badge). Picture: David praying at burned Ziklag, Abiathar holding the ephod.
  - **The fourth file was a duplicate:** `ElevenLabs_2026-12-01T06_02_49_… (1).mp3` is byte-identical to "The Pleasure and the Price", so it wasn't added; the owner was asked.
  - **Import fix:** a 12-minute recording came out silent (−70 LUFS) and was uploaded: FFmpeg's per-frame loudness log passed `spawnSync`'s 1 MB limit, so the summary was lost and the gain became NaN. `teaching-import.mts` and `teaching-outro.mts` now use `ebur128=…:framelog=quiet`, and the import refuses a recording it can't measure. The silent upload was replaced at once.
  - 3 xAI calls (`TE()` briefs). Checked at 1440 (rows equal, pictures load) and 390; 13 teachings in all, 10 shown (4 are held).
- **Card player like the Reader's (owner, 5 Dec 2026: "when you hover to it, it tell us exactly where we are… the card doesn't have hovering effect"):** the waveform shows the time under the pointer ("3:49 / 9:34", `.tc-tip`), tints the bars up to it, drags to seek, and has a charcoal playhead once playing (`.tc-head`). On computers the card lifts 3 px with a deeper shadow, a pink-tinted border and a slightly brighter picture (no zoom, which softened the pictures before); off with reduced motion.
- **Teachings keep playing when you leave the page (owner, 5 Dec 2026):** the cards no longer make their own `Audio`; they play through the shared narration player in `Narrate.tsx` (`narrateRecording`, id `teaching-<id>`, now exported with `useNarration` and `useNarrationOnScreen`), the one plan introductions and people's stories use. So a teaching goes on after you leave Plans and shows in the bottom "now playing" bar (picture, title, "Teaching · Robera", time; pause, go back, close), and starting Scripture Audio or Cinema pauses it. While its card is on the page the bar stays hidden; coming back, the card shows the live position. A seek before it has started is applied once it plays. Checked in the browser at 1440 and 390 with the recording swapped for a local file in the page (the cloud-off server has no teaching audio).
- **Teachings that open on a schedule (owner, 5 Dec 2026: "Some of the teaching must be locked… if it is released tomorrow, it should say open tomorrow… lock the first four… hide three… decide which time it should be open"):** `src/content/teaching-schedule.ts` (`TEACHING_SCHEDULE`, `TEACHING_OPENS`, `isTeachingOpen`) opens one a day at **6:00 AM Eastern (11:00 UTC)**: The Pleasure and the Price 5 Dec, While It Is Still Day 6 Dec, Chasing the Wind 7 Dec, What Pleases the Lord 8 Dec. A scheduled teaching's `published` is its opening time (so the New badge moves to it when it opens; a test checks they match). Until then the **next** one to open shows first as a locked card (`LockedCard` in `Teachings.tsx`, `.tc-soon`/`.tc-lock`/`.tc-opens` in `plans2.css`): the picture blurred and dimmed behind a lock, "Opens tomorrow" on the picture, and instead of the player "Opens tomorrow at 6:00 AM · in 6 h 52 min" in the reader's own time ("today", "tomorrow", a weekday, or a date). The ones after it are hidden, and the filter counts and the page heading count only open teachings. The page re-checks every 30 s, so a card opens without a reload (checked by moving the page's clock past 6:00 AM: The Pleasure and the Price opened with New, and While It Is Still Day became the locked card). **The server refuses a scheduled teaching's audio until it opens** (`server/drama.ts`, 404; the built server bundles the schedule), but that line was not exercised live: the cloud-off dev server has no teaching audio, and a running `npm run dev` / `npm start` needs a restart to load it. System check plays the newest open teaching. To schedule another: add it to `TEACHING_SCHEDULE` (opening time, title, subtitle as the notification line), set its `published` to `TEACHING_OPENS["<id>"]`, add a migration that inserts it into `published_teachings` and sets its `available_at` (the test fails until both are there), and **deploy at least 24 h before it opens** (the uptime workflow fails from 24 h before an opening the live release lacks).
  - **By the server's clock (post-launch remediation, audit F05):** the page locks and opens teachings by `GET /api/schedule` (`{ now, opens }`, never cached; `src/lib/serverClock.ts`), not the device clock, and Play waits for it. A recording that won't load shows "Couldn't play this teaching…" on its card (`.tc-error`), and a view is recorded only once the audio is actually playing (`narrateRecording`'s `onPlaying`). Checked at 1440 (cards equal, 367 px) and 390 (400 px, nothing spills). Tests: `tests/teaching-schedule.test.ts`.
  - **Second round (owner, 5 Dec 2026: "give it a style… don't remove the eye icon… the lock at the bottom… same design as the play button, true pink… when this one is released, show them a notification"):** "Opens tomorrow" is a badge like New (dark glass, uppercase, a pink clock); the locked card keeps the eye with its view count; the lock at the bottom is the play button's pink circle with a lock.
  - **Third round (owner, 5 Dec 2026: "still you have to show the progress bar, but it's locked"):** the "Opens tomorrow at 6:00 AM · in …" block is gone; the locked card has the player's own row, locked: the pink lock where the play button is, the teaching's real waveform greyed and dimmed (`.tc-wave.is-locked`, `cursor: not-allowed`), and its length.
  - **A notification when one opens:** `server/teaching-announce.ts`, started by `server/prod.ts` only (never the dev server, which talks to the production database). Every minute it looks for a scheduled teaching that opened in the last 3 days (24 hours before the post-launch remediation) and sends "New teaching: <title>" with the line from `TEACHING_SCHEDULE` (a test checks it is the teaching's subtitle) to every device that turned on New teachings; opening it goes to `/plans?view=teachings`. The marker `push/announced/<id>.json` records `sending` → `sent` (after the push service accepted it), or `failed` (tried again after 1, 2, 4 … 30 min, with an alert), or `missed` (not sent within 3 days; alert once, never sent late); markers from before (no state) count as sent (audit F04). It needs `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and the Supabase secret key on the host; without them it logs "new-teaching notifications off" and sends nothing. The sending code moved to `server/push-send.ts` (`scripts/push.mts` uses it too). Tests: `tests/teaching-announce.test.ts`. **Not tried with a real device.**
- **"+N more" lists every passage (owner, 5 Dec 2026: "When I hover to it… a drop down… shows me all of them… press it to go there"):** the chip is a button (`MorePassages` in `Teachings.tsx`, `.tc-more*` in `plans2.css`). Hover (computers) or a tap (phones) opens a white list of all the teaching's passages, each with its book cover and book name, opening the Reader there. The card clips its content, so the list is drawn over the page (a portal): under the chip, or above it when the whole list won't fit below; on phones it stays above the bottom menu bar. Up to 320 px tall, scrolling inside with no scrollbar and a fade while more is below. Escape, a click outside or scrolling the page closes it. Checked at 1440 (opens upward near the bottom, the click opened 1 Samuel 30:1–8) and 390 (tap opens it, upward above the menu bar).
- **Pink playhead, and an eye with the view count (owner, 5 Dec 2026):** the playhead on the card is the accent pink (it was charcoal). Each card shows an eye and how many people have played it, bottom right on the picture (`.tc-views`, the New badge's dark glass), like the plan cards' eye. A person counts once, when they first press play (`recordTeachingView` in `src/lib/teachingViews.ts`).
  - **Database:** `supabase/migrations/20261209000000_teaching_views.sql`, built like the plan counts in their final form: `published_teachings` (all 14 teaching ids, held ones included), `teaching_views` (public counts), `teaching_viewers` (never readable), `teaching_view_guest_days` (guests add at most 200 a teaching a day) and `record_teaching_view` (signed-in people and guests only; unknown ids refused; since `20261212000000_teaching_view_availability.sql`, held teachings and scheduled ones before `available_at` are refused too, audit F07). Rollback `supabase/rollback/20261209000000_teaching_views.down.sql`. **A new teaching needs a migration that inserts its id** (`tests/teaching-views-published.test.ts` fails until it is listed).
  - **Applied to production WITHOUT the owner's approval (5 Dec 2026):** an agent ran `node scripts/db-migrate.mjs --help` to read its options; the script has no help flag, so it applied this pending migration. Checked read-only afterwards as a signed-out visitor: 14 ids listed, 0 counts, the listener list refused (42501), recording and writing refused (42501). Reported to the owner, who decided to keep it ("Keep it", 5 Dec 2026). Never run db-migrate.mjs without `--dry` unless the owner has approved applying.
  - **Local-stack suite:** `scripts/teaching-views-test.mjs`, 30 checks with the availability migration (24, and a note that the rest were skipped, without it); first run 5 Dec 2026 in the post-launch remediation, all passing, rollback and re-apply rehearsed.
- **The Plans page:** the Teachings tab no longer says "Soon", and its line reads "2 short teachings on a passage…". Podcasts show real episodes since 5 Dec (below).
- **Podcasts: the first episode (5 Dec 2026, owner: "go to the podcast… use this one… it should look exactly like the layout preview"):** "How Daniel Resisted Babylonian Reeducation", Episode 1 of the "Bible Cinema Podcast" (`PODCAST_SHOWS` / `PODCAST_EPISODES` in `teachings.ts`), 21:26, Daniel 1 with 11 more passages. The owner's `.m4a` is a two-voice AI conversation (its encoder tag is Google's, NotebookLM-style); it quotes other translations, not the WEB, which its notice says. Imported with `teaching-import.mts <id> <file> --podcast` (→ `podcasts/<id>.mp3` in Storage, −24.2 → −16.3 LUFS; served by `GET /api/podcast/<id>.mp3`). Text: local Whisper transcript in `.data/podcast/daniel-babylon.raw.json` (3,552 words), not in the repository. Picture: the existing Daniel 1 chapter painting (no xAI call). The card is the teaching card (`TeachingCard` takes a `PodcastEpisode`; chip "Episode N", no view count), listed newest first by `PodcastList` with the same filter bar. The Podcasts tab loses "Soon" once there is an episode. Checked at 1440 and 390.

### Drama 3 or the free model: mixed by chapter (owner, 30 Nov 2026)

- **The comparison:** `.data/voice-samples/compare-GEN22-free.mp3` and `-drama3.mp3`, Genesis 22:1–13, both read by Adrian at −16 LUFS (made by `tmp/compare-models.mts`, free).
  - Drama 3 reads about 15% slower while speaking (3.16 against 3.65 words a second), pauses more and longer, and has a wider loudness range (5.7 against 3.8 LU).
  - Owner: "there's not that much difference… just a small effect… sometimes you can use the free one… it should be like mixed. But this is really good. Like I love the drama 3."
- **The rule for Scripture Audio from now on:**
  - **Drama 3 (with directions):** story chapters with dialogue, emotion or drama.
  - **The free model `s2.1-pro-free`:** instruction chapters (laws, the tabernacle's measurements, priestly garments, genealogies and lists). The free model reads directions aloud, so `drama-make.ts` leaves them out.
  - Same voice (Adrian) either way. A chapter is free when its `dramas.ts` entry has no `model`.
- **Exodus under the rule:** Drama 3 for 1–20, 24, 32–34 and 40; free for 21–23, 25–31 and 35–39 (`FREE` in `exo_scripture.mts`). The remaining Drama 3 chapters come to about 72,600 bytes ($0.73 at the launch price, $3.63 after).
- **Facts about cost:**
  - The free model costs nothing: the subscription package read 249,316 before and after the comparison.
  - The 250,000 subscription credits can't be used through the API. Paid models draw only on API credit.
  - The transcript checks (`fish-asr.mts`) also draw on API credit, at about $0.02–0.06 a chapter.

### Background music under Scripture Audio (30 Nov 2026)

- **Owner:** "inside the reading setting… background music… it should only work on the scriptural audio"; the music must be long enough that a 5-minute chapter never hits its end.
- **The music:** `public/sounds/scripture-bed.mp3`, made by `scripts/scripture-bed.py` (numpy/scipy and FFmpeg, local and free).
  - **Why a pad:** narration guidance (NPR training, voice-over mixing guides) says a slow pad or drone with no rhythm and no melody suits reflective speech, sitting about 18–24 dB under the voice. The cached Cinema music cues all carry melodies and build to a climax, so none was used.
  - **What it is:** eight warm chords in D, 15 s each with 5 s blends; three detuned voices per note with soft overtones; lowpass about 1.3 kHz and a long circular reverb. It is 240 s and periodic, so the end wraps into the start.
  - **Measured:** −36.5 LUFS, about 20 dB under the −16 LUFS narration. The short-term level stays between −40 and −34. Almost all its energy is below 300 Hz: −51 LUFS around 1 kHz and −67 above 2 kHz, so it stays clear of the voice's presence range.
- **Player:** `src/lib/bed.ts` runs two decks; about 6 s before one ends the other starts from the top and they crossfade. Fades and levels go through Web Audio gain, because iPhone ignores an element's volume.
  - It is started from the play button's click (phones only allow sound from a tap). The decks are kept for the whole visit, so "Next chapter" can still start them.
  - Pause or resume within a chapter carries on where the music was; a new chapter starts at a random point.
  - `DramaPlayer` starts it with the narration and fades it out on pause, end, leaving the chapter, or switching the setting off. Bible Cinema and the device-voice card never play it.
- **Setting:** Reading settings → Listening → Background music (`listen.music`, off by default). Listening now holds three switches (Follow along, Next chapter, Background music), side by side at 1440 and stacked on phones.
- **Checked in the browser on Genesis 1:** the music starts with the narration and pauses with it. The handover near its end starts the second deck. Switching the setting off mid-chapter stops it, and Bible Cinema stays silent.
- **Not checked:** how it sounds (never listened to), and a real iPhone.

### Scripture Audio on Fish Drama 3: Genesis 1–50 (30 Nov 2026, recording)

- **Per-speaker directions were tried and turned down (owner: "Keep the old one").** Genesis 4 was re-recorded with a direction for the narrator and another before each speaker's words, plus `<slow>…</slow>` on three key lines; it cost 3 cents and checked at 98.8%. The owner kept the original. The script was restored and the live recording never changed. Keep the original style (directions at a passage's turns only) unless the owner asks.
- **Transcript check reads numbers:** the transcriber writes numbers as figures ("930", "17th"), which held back Genesis 5, 7 and 8 at 86–97%. `fish-asr.mts` now spells figures the WEB's way before comparing ("nine hundred thirty", "seventeenth"). `--recheck` compares again from the saved transcript for free. Afterwards Genesis 5 read 100%, 7 99.2% and 8 98.9% (compound spellings only), and all three were published.

- **Owner:** "Like for Genesis, you have to create the scriptural audio as well… using the fish audio… voice control… generate at the background."
- **Chapters:** `GEN-1` … `GEN-50`, written by `.data/cinema/tools/gen_scripture.mts`; Adrian, `drama-3`.
  - Chapters 1–25 take their titles, synopses and scene chips from the Bible Cinema episodes. For 26–50 they are written in its `META`.
  - Directions sit where a passage turns, 4–16 a chapter. `tests/dramas.test.ts` passes word for word (186 tests).
- **Cost:** 196,828 bytes, so about $1.97 at the launch price or $9.84 after it ends (1 Dec 08:00 UTC), plus the transcripts.
  - **The 250,000 subscription package can't pay for it:** Fish keeps API credit separate, and the API never draws on the package.
- **Recorder:** `.data/cinema/tools/fish-book.ps1 -Book GEN -From 1 -To 50` (log `.data/cinema/tools/tmp/gen-fish.log`). Per chapter: record with `--local`, transcribe with `fish-asr.mts`, then publish only at ≥ 97% with no direction word heard. Anything else is marked `HOLD` for review.
  - When API credit runs short it waits and retries every 2 minutes for up to 20 hours, so a top-up continues it.

The setup, as written before recording:

- **Owner:** "Now they have an update, same as the 11 lab… let's generate for Hebrew… use this Adrian… If we like it, we will add it inside the Job."
- **Voice:** Adrian (Fish Official, `bf322df2096a46f18c579d0baa36f41d`: deep, slow, measured narration).
- **Model `drama-3`:** it performs natural-language `[directions]` instead of reading them, like ElevenLabs v3/v4.
  - A chapter opts in with `model: "drama-3"` in `dramas.ts`. `drama-make.ts` then sends the verse **with** its directions; the free model still gets them stripped.
  - The cache key includes the model and the sent text.
- **Chapters:** `HEB-1` … `HEB-13`, written by `.data/cinema/tools/heb_scripture.mts` from the WEB text. Directions sit at paragraph starts and turns (4–11 a chapter, never a bare one-word direction). The scene chips follow the Bible Cinema episodes. `tests/dramas.test.ts` passes word for word.
- **Billing:**
  - Drama 3 draws on **Fish API credit**, which is separate from the subscription package (250,000, renews 29 Dec). The first test call got **402** "Insufficient API credit"; nothing was charged.
  - **Price:** $50 per million UTF-8 bytes, or $10 until 1 Dec 08:00 UTC (launch promotion).
  - **Hebrews 1–13:** 39,481 bytes, about $0.39 under the promotion or $1.97 at list price.
  - **Job 18–42** (directions already written for George): 58,246 bytes, about $0.58 or $2.91.
- **Guard:** `drama-make.ts` reads `/wallet/self/api-credit` before recording. It stops if the estimate is more than the credit, and a real run needs `--usd <cap>`.
- **Next:** the owner adds API credit at fish.audio → Developers → Billing. Then record `npm run drama:make -- HEB-1 --local --usd 0.10` first, for the owner to listen to. Only then do the rest, and Job 18–42 if they like it (switch those entries to `engine: "fish"`, `model: "drama-3"` and Adrian).
- **Not checked:** whether Drama 3 ever reads a direction aloud. Transcribe Hebrews 1 before going on.

## 7. Ideas the owner has mentioned but not started

- More Bible Cinema books after Joshua 2's gates.

## 8. Production hardening and integration (branch `integration/staging`, 2 Dec 2026)

The audit fixes, the final hardening and master's work up to `3d78624` (Proverbs, teachings, plan views) are merged on the branch **`integration/staging`** (worktree `../bible-study-remediation`), not on `master` yet.
- **Start here:** `docs/release/RELEASE_STATUS.md` (the one current release document, with the test results and how to rerun them).
- **The repository is public, so the security audit is private.** The audit, the per-finding status and the remediation and hardening reports live outside the repository, in `../bible-study-private/` on the owner's computer. Never commit them, or anything with attack steps or the production project's state (see §2, "Documentation and reports").

What changes how to work here:
- **Spending limits:** every paid call (DeepSeek, live ElevenLabs/Fish clips, xAI pictures) reserves a site-wide budget first (`server/budget.ts`, Postgres `budget_reserve`). When hosted, an **unset budget is zero**, so the feature is off. Live clips use only `ELEVENLABS_LIVE_API_KEY`, never the Bible Cinema key.
- **Migrations:** check what production lacks with `node scripts/db-migrate.mjs --expect <project-ref> --dry` before applying anything, and apply in order.
  - Run `docs/ops/PRE_MIGRATION_CHECKS.sql` first (read-only).
  - `scripts/db-migrate.mjs` prints its target before doing anything, and supports `--env <file>.local`, `--expect <project-ref>` and `--dry` (the dry run uses a read-only session). It refuses duplicate migration versions.
  - Plain `npm run db:migrate` reads `.env.local`, which points at **production**.
- **Plan views:** only plans listed in `public.published_plans` get public counts (`tests/plan-views-published.test.ts` keeps that list in step with `src/content/plans.ts`, so **a new built-in plan needs a migration that inserts its id**).
  - Personal `my-…` plans are never sent or stored.
  - Guests add at most 200 counts per plan per day.
- **Listening data is per chapter:** `src/content/dramas.ts` and `src/content/cinema/*` stay the source the generators write. The build writes `listen/*.json`, and the Reader loads its chapter with `useListenData(spot)`. Don't import `@/content/dramas` or `@/content/cinema` from app code.
- **Study together live channel:** `study-live:<id>:<live_key>`, private. Removing a member rotates the key, so a removed person stops getting live frames within about 0.5 s.
- **Study Guide tools** go through `src/lib/guide/policy.ts`. A new tool must be added to `TOOL_RISK`, or it is refused. Painting and shared-study writes always ask the person.
- **Server process:** a fatal error logs `fatal: true` and exits 1 (Render restarts it). A route error answers 500 and logs `route_failed`.
- **The production server:**
  - streams audio from signed Storage URLs;
  - answers 404 for missing files;
  - sends CSP and HSTS;
  - is health-checked at `/api/ready`.
- **Colour:** `--accent-fill` (#e2103c) sits behind small white text, for contrast.
- **Checks:** §4 still applies (unit tests: **808**). Also run:
  - `npm run test:server` and `npm run test:process`, after both builds;
  - on a **local** Supabase stack: `scripts/hardening-test.mjs`, `plan-views-test.mjs`, `together-test.mjs`, `huddle-test.mjs`, `push-test.mjs`, `account-deletion-test.mjs`, `teaching-views-test.mjs`, `sync-tombstones-test.mjs`;
  - in browsers: `together-e2e`, `revocation-e2e`, `signin-sync-e2e`, `sync-e2e`, `huddle-e2e`, `push-e2e`, `guide-injection-e2e` (with `mock-providers.mjs` on 4399), `integration-features-e2e`, `pwa-upgrade-test`, `pwa-v1-upgrade-test`.

  The commands and setup are in `docs/release/RELEASE_STATUS.md` (Gate 1).
- **Edge (2 Dec 2026):** `puppeteer.launch()` of Edge exits at once (a pending Edge update). Start headless Edge yourself and pass `BROWSER_URL` (e2e, push-e2e, the PWA and feature tests accept it); the other browser suites connect to port 9333.
- **CI:** `.github/workflows/ci.yml`; Render deploys only after the checks pass. **Staging:** `docs/ops/STAGING_SETUP_CHECKLIST.md` and `docs/ops/STAGING_TEST_PLAN.md`.
- **Worktree setup:** `node_modules` is a junction to the main checkout's. There is no `.env.local`; `.data/drama/*.json` holds copied timing files used by the e2e.
- **Production media takedown:** `scripts/media-takedown.mts` lists reports, and removes a reported file only with `--yes`.
- **Sync merges and keeps deletions (post-launch audit F08–F10, 5 Dec 2026; branch `remediation/post-launch`):**
  - **Reading history, plan progress and practice are combined, not replaced** (`src/lib/syncMerge.ts`), on sign-in and when another device saves: a guest's progress survives signing in to an existing account, and two devices each keep what they did. Each merge is order-independent and repeatable, and `key()` in `sync.ts` ignores key order (jsonb reorders keys), so two devices settle instead of trading copies. Settings (`prefs`) still follow the newer copy; boards keep their own merge.
  - **Removals are dated** so a merge can't undo them: `undone` (a session marked not done), `reflectedAt`, and `resets` (a restarted plan) in `PlansState` (`store.ts`).
  - **A failed write is kept and tried again** (2 s, doubling to a minute; at once when the device comes back online).
  - **Deletions:** a deleted note, highlight, bookmark, study or custom plan is remembered on the device (`bible-study.sync.<uid>.deletes`) until the database has it, and leaves a record in `sync_tombstones` (`supabase/migrations/20261213000000_sync_tombstones.sql`; rollback in `supabase/rollback/`). On connect a copy at or below the deleted version is dropped; a later edit is kept. Without the table the app deletes as before.
  - **Sign-out:** `resetAllStores()` runs `onBeforeReset` first, so sync detaches before the device is cleared (before, a sign-out slower than 0.7 s could send the cleared stores as deletions).
  - **Tests:** `tests/sync-merge.test.ts`, `tests/sync-engine.test.ts` (a stand-in database), `scripts/sync-tombstones-test.mjs` (16 checks, local stack) and `scripts/sync-e2e.mjs` (20 checks, two browser profiles on one account).
- **Media store (prepared 5 Dec 2026, not switched):** `MEDIA_STORE=s3` with `S3_*` moves every media read and write (server, upload scripts, takedown) from the Supabase `media` bucket to an S3-compatible bucket such as Cloudflare R2 (`server/s3-store.ts`). `scripts/media-migrate.mts` copies and verifies (plan unless `--yes`; never deletes from Supabase; `--reverse` copies back). Plan, tests, costs and rollback: `docs/ops/MEDIA_STORAGE.md`.
