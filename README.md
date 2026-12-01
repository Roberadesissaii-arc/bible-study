# Bible Study

A Bible-study workspace for slow reading, listening and study: a Reader with recorded and device narration, **Bible Cinema** (dramatized audio episodes), an AI Study Guide, notes that can be handwritten onto the page, guided plans, a visual Study Studio, people, maps, timelines and practice.

The text is the **World English Bible** (public domain). Everything the app writes itself — summaries, guides, dramatized dialogue — is labelled as such and kept apart from Scripture.

```powershell
npm install
npm run dev          # http://127.0.0.1:5173
npm run check        # typecheck + lint + unit tests + production build
```

> **Continuing this work, or an AI agent picking it up?** Read [`CLAUDE.md`](CLAUDE.md) first. It records the owner's design rules, the current state of every feature, what is waiting for approval, and what lives only on the original computer.

---

## Contents

- [Handoff (for people and agents)](CLAUDE.md)
- [Features](#features)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Project layout](#project-layout)
- [Audio: Scripture Audio and Bible Cinema](#audio-scripture-audio-and-bible-cinema)
- [Pictures](#pictures)
- [Accounts, data and limits](#accounts-data-and-limits)
- [Bible text and provenance](#bible-text-and-provenance)
- [Testing](#testing)
- [Deploying](#deploying)
- [Known limitations](#known-limitations)

---

## Features

**Bible Reader** (`/read/:book/:chapter`)
- Every chapter opens with a card: the chapter's own painting (Genesis, Joshua, Proverbs, Daniel, Revelation and more), a title and summary, and a player.
- **Scripture Audio | Bible Cinema** switch above the card (remembered):
  - *Scripture Audio* reads the chapter word for word — a recorded narration where one exists (Daniel 3), otherwise the device's voice. Verse follow-along, click a verse to play from it, speed, resume, keyboard (Space, ←/→, `[` `]`), lock-screen controls and continuous play into the next recorded chapter.
  - *Bible Cinema* plays a dramatized episode when one exists (Daniel 1–12 are published). Scenes, characters with hover cards and profile links, and the scene's source verses lightly marked in the text. It is never presented as the Bible text.
  - The progress bar can be a fine waveform or one bar per verse / spoken line (switch in the player).
- Range selection, highlights, bookmarks, notes, cross-references, "Picture this" scenes, people in the chapter, linked names with profile cards.

**Study Guide (AI)** — a side panel backed by a server route (`POST /api/guide`, DeepSeek). It reads passages, searches, draws diagrams and family links, opens pages, adds to studies, and can **write margin notes on a chapter** in handwriting. Quotes always come from the installed text; private notes are never sent.

**Notes & Saves** (`/notes`)
- Notes, highlights and bookmarks, saved in the browser or synced to an account.
- Before anything is saved, each tab opens on a start page of the same height:
  - Notes: an example note on Daniel 3:17–18 with a handwritten margin remark.
  - Highlights: a page of Psalm 23 marked with a highlighter.
  - Bookmarks: reference chips that feed Practice & Review.
- Finding saved items: each tab has one filter panel with search, a filter and Export. Notes filter by tag (sorted by use, with counts, plus "Untagged"); highlights and bookmarks filter by book. A status line shows "3 of 7 notes" with Clear filters, and the tags on each note filter when clicked.
- Note writing: the title, the note and the tags can each be written by the AI (✦), or all at once. A note can be **written on the page**: handwritten in the margin with an arrow to its verse, and the verses underlined, circled, boxed or highlighted.

**Study Studio** (`/studio`)
- Cards for passages, people and notes, connections between them, an outline and handouts.
- The study title is plain serif text; click it to rename.
- Right-click a card, a connection or the empty canvas for actions: edit, open, add a note, connect, duplicate, delete and more. Hovering a card highlights its connections and fades the rest.
- Auto-connect and Clear sit in the canvas's bottom-left corner.
- **Study together:**
  - Share a study with other accounts through an invite link, and everyone edits the same canvas live: changes save for everyone, and edits made at the same moment are merged card by card.
  - You see who is here, their cursors and the card each person is on, and each person keeps their own pan and zoom.
  - The owner can copy or replace the link, remove people or stop sharing; others can leave.
  - Asking the Study Guide to build a study while a shared one is open fills that shared study, so everyone sees it.
  - It needs an account (not a guest); up to 12 people per study.

**Games** — Practice & Review → Games: six games made from the app's own material. *Who am I?* (name the person from clues out of their profile; fewer clues score more), *Verse Builder* (tap a well-known verse back into order), *Books in Order* (put five books in Bible order), *Which Book?* (pick the book a well-known verse comes from), *Which came first?* (tap the earlier of two events from a timeline) and *Bible Board* (five categories of questions worth 100 to 500, for one to four players; a fresh ready-made board each time, or one the Study Guide writes, which can be saved, follow your account once its database change is applied, and be shared as a link). Best scores stay on the device.

**Huddle** — a live Bible quiz for groups. One person hosts on a big screen (Practice & Review → Huddle), and everyone joins at `/play` with a 6-digit code on their phone, no account needed. Choose a quiz from the dropdown in the bottom-right corner of the Huddle card (ready-made sets, your Study Guide quizzes, or **Make one with AI…**), or ask the Study Guide directly ("Make a Huddle quiz on Ruth"). The host's lobby shows the code as large digits with Copy code, the players as they join (each with a portrait face), and Start. Each question runs to the end of its timer; the reveal shows a bar chart of how many picked each answer. The host's screen has sound (lobby music, a countdown with ticks, a gong at time-up, reveal, leaderboard and podium) and phones play correct or wrong, with a Sound on/off button. The sounds were made once with ElevenLabs (`npm run huddle:sounds -- make`, paid, needs a recorded approval; `-- plan` shows the cost for free) and live in `public/sounds/huddle/`. Every question comes from a passage; quick right answers score more, scored by the server. Players can pick their own face from the People portraits when they join, or leave it on Auto. The host can go full screen and end the game from any screen; a game left running shows on the Huddle home with Resume and End.

**Practice & Review** — passage-linked questions, and *Review saved verses*: your bookmarks as flashcards (say it from the reference, reveal, mark it known), with a queue that puts new and long-unreviewed verses first.

**Study Plans**, **Bible Library** (books, people, scenes, family trees, glossary, topics, planner, compare, name meanings), **Maps & Timelines**, **Practice & Review**.

**People** — 90+ people with portraits, bios, profiles, the passages where they speak, and a first-person retelling read in their own voice (clearly labelled as not Scripture).

---

## Getting started

Requirements: **Node 22+**, and for audio work **FFmpeg/FFprobe** on the PATH.

```powershell
npm install
copy .env.example .env.local   # then fill in what you use (see below)
npm run dev
```

The app runs without any keys: the Study Guide falls back to a local helper, narration falls back to the device's voice, and data stays in the browser.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with the API routes (Vite plugin) |
| `npm run check` | Typecheck, lint, unit tests, production build |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | Browser journey against the production build (Edge, see [Testing](#testing)) |
| `npm run build:server` / `npm start` | Bundle and run the production server (`server/prod.ts`) |
| `npm run db:migrate` / `db:check` / `db:admin -- <email>` | Supabase migrations, health check, make an admin |
| `npm run db:test -- <local postgres url>` | Test migrations + rollback on a **local** PostgreSQL |
| `npm run cinema -- <id> <validate\|estimate\|remix\|generate\|verify\|publish>` | Bible Cinema production engine |
| `npm run cinema:script -- <id>` | Print an episode's script for review |
| `npm run drama:make -- DAN-3 --budget N` | Record a Scripture Audio narration |
| `npm run voices:pregen` | Pre-make People voice clips |
| `npm run import:web` | Re-import the Bible text from eBible.org |

---

## Configuration

All keys live in `.env.local` (git-ignored). **Server keys are never prefixed with `VITE_`** — anything with that prefix is bundled into the page.

| Variable | Used for |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Sign-in and synced data in the browser (public; RLS protects data) |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_DB_URL` | Server: storage for audio and pictures, usage records, migrations |
| `DEEPSEEK_API_KEY` (`DEEPSEEK_MODEL`) | Study Guide, note help, chapter titles |
| `ELEVENLABS_API_KEY` | Narration, People voices, Bible Cinema production |
| `FISH_API_KEY`, `FISH_VOICE_ID` | Fallback narration |
| `XAI_API_KEY` | Painting chapter images, scenes and portraits |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Per-minute limits shared by every server |

Setting up Supabase (project, auth redirect URLs, migrations, admin) is described in [`docs/supabase-setup.md`](docs/supabase-setup.md).

---

## Project layout

```
src/
  pages/            routes (Reader, Home, People, Studio, Plans, Notes, Library, Atlas, Practice, Admin)
  components/       UI (DramaPlayer, ChapterCard, CinemaPlayer, ListenModes, NoteEditor, InkNotes, GuidePanel…)
  content/          authored data — people, scenes, plans, chapter images, voices
    cinema/         Bible Cinema episodes (types, Joshua 2, Daniel 1–12, shared Daniel sounds)
    cast.ts         character voice registry (+ portraits, bios)
    pronounce.ts    pronunciation registry
    dramas.ts       Scripture Audio narrations
  lib/              corpus, references, stores/sync, accounts, guide tools, listening state
    cinema/         timeline maths, script validation, presets, cost estimates
  styles/           plain CSS with tokens (accent #FD1843)
server/             API routes (guide, voice, drama, cinema, note-assist, plan images), runtime (local/Supabase), Redis limits, prod server
scripts/            importers, painters, narration maker, e2e, db tools
  cinema/           Bible Cinema engine: assets, ledger, guarded ElevenLabs client, procedural sound, mixer, compare, generate
supabase/
  migrations/       applied with npm run db:migrate
  pending/          written and tested, waiting for approval before production (Cinema records)
  rollback/         rollbacks for pending migrations
  tests/            stand-ins used to test migrations on a local PostgreSQL
tests/              Vitest suites
public/             Bible text (data/web), chapter paintings, scenes, people, covers
```

---

## Audio: Scripture Audio and Bible Cinema

Two separate experiences that share only the voice and pronunciation registries and the audio tools.

### Scripture Audio
Word for word. `scripts/drama-make.ts` records each verse with ElevenLabs (with its neighbours as context), adds a short opening sound, levels to −16 LUFS, transcribes the result and checks it against the text, then saves `drama/<id>.mp3` and its verse timings to storage. `tests/dramas.test.ts` proves every verse's spoken words are the WEB text.

### Bible Cinema
A dramatized adaptation — dialogue, sound and music — that stays faithful to the passage. Every line and action is classified (*Scripture exact*, *paraphrase*, *dramatized*, *action stated*, *action interpreted*); exact lines are checked word for word against the WEB text, invented lines must say why they are faithful, and the adaptation is labelled in the player.

The engine (`scripts/cinema/`, logic in `src/lib/cinema/`):
1. **Validate** the script and build a **timeline from measured durations** — lines play one after another; any accidental overlap fails the render.
2. **Generate** only what is missing (cache keys cover provider, model, voice, text, settings, pronunciation), through a single guarded client: paid calls need `CINEMA_ALLOW_PAID=1` *and* a recorded approval; every request is **reserved in an account-wide ledger** first, settled at its real cost, and a request that may have been charged is never retried.
3. **Mix** deterministically with FFmpeg: dialogue, narrator, environment, effects and music buses; loudness-matched voices with intentional performance levels; convolution reverb from locally made impulse responses; calculated ducking; local sound design for simple textures.
4. **Master** to −16 LUFS and check the **encoded MP3's** true peak, mono compatibility and silence; keep lossless stems locally.
5. **Verify** by transcribing the dialogue and comparing it with the script (spoken stage directions are flagged).
6. **Publish** (needs a recorded approval) to storage; the player reads `/api/cinema/<id>/manifest.json` and `episode.mp3`.

Changing a level, time, fade or reverb is a free remix — nothing is regenerated. Production is gated (plan → sample → full episode → publication), each with the owner's approval.

---

## Pictures

`scripts/paint-missing.mjs` paints chapter images, scenes and portraits with xAI (`grok-imagine-image-2.0`) and converts them to WebP with thumbnails. Recurring people are described identically in every brief so they look the same across chapters (e.g. Joshua ages from chapter 13). Chapter pictures are registered in `src/content/chapter-images.ts`.

---

## Accounts, data and limits

- **Guests** keep everything in the browser. **Accounts** (Supabase Auth) sync notes, highlights, bookmarks, studies and plans; row-level security means each person reads only their own rows.
- **Limits:** `server/runtime.ts → admit()` checks same-origin, accounts, per-minute bursts (Upstash Redis, with an in-memory fallback) and daily allowances per plan. Admins manage plans at `/admin`.
- Made audio and pictures are stored once in the private `media` bucket and reused.

---

## Bible text and provenance

- **Edition:** World English Bible, 66-book protocanon edition (WEBP), eBible.org `engwebp`, public domain ("World English Bible" is a trademark; the text must not be altered and still called WEB).
- **Import:** `scripts/import-webp.mjs` downloads the USFM archive, records its SHA-256 and fails on any missing book, chapter or leftover markup: 66 books, 1,189 chapters, 31,103 verses.
- All Scripture shown anywhere is read from this corpus at display time. Authored material is labelled ("Study aid · not Scripture", "written for this app", "dramatized adaptation").

---

## Testing

- `npm test` — **121 unit tests**: references, corpus, plans, studies and persistence, people and family links, narrations word for word, Bible Cinema scripts (exact-line checks that catch changed, missing, added and reordered words), voice registry, timeline overlap detection, cache keys, the spending ledger and the paid-call guard.
- `npm run e2e` — **51 browser checks** on the production build in headless Edge (`puppeteer-core`): journeys, refresh recovery, plans, search, deep links, studio interactions, accessibility basics, listening modes, and four screen sizes. Start Edge first:
  `msedge --headless=new --remote-debugging-port=9333 --user-data-dir=%TEMP%\bs-edge --no-first-run about:blank`
  If `npm run e2e` can't launch Edge itself, start it this way first. Steps that read the Reader selection must wait for its label, which updates a frame after the URL (see `CLAUDE.md` §4).
- Study together has two extra suites that run only against a **local** Supabase stack (Docker; see `CLAUDE.md` §6):
  - `node scripts/together-test.mjs` covers the security rules and live updates.
  - `node scripts/together-e2e.mjs` runs two accounts in two browsers.
- Huddle has the same kind of local-only suites: `node scripts/huddle-test.mjs` (security and scoring) and `node scripts/huddle-e2e.mjs` (a whole game, a host and two phones). With `HUDDLE_SCREENS=1` (once `supabase/migrations/20261203000000_huddle_screens.sql` is in the local stack) both also test Huddle on a TV (`/tv`) with the host's phone as the remote.
- `npm run db:test -- postgres://postgres@localhost:<port>/postgres` — applies every migration (plus pending ones) to a **local** database with Supabase stand-ins, checks RLS and grants, then rolls back and re-applies.

---

## Huddle on the TV

In a Huddle game, **Show on TV** puts the big screen on a TV and turns the host's device into the remote. The TV only ever gets what a player sees, never the answers before the reveal. There are three ways:

- **A TV with a web browser:** open `http://<this computer's Wi-Fi address>:5173/tv` on the TV and type the 4 letters it shows into the host's device.
- **From a computer (Chrome or Edge on `localhost`):** **Cast to a TV** lists the Chromecasts on the Wi-Fi; the TV connects by itself.
- **From an Android phone, straight to a Chromecast:** needs the one-time setup below. An iPhone can't cast to a Chromecast from a web page (use a computer, or AirPlay to an Apple TV).

### One-time setup for casting from a phone

1. **Register (owner only; Google charges a one-time $5).** Sign in at [cast.google.com/publish](https://cast.google.com/publish) and pay the developer fee.
2. **Add the app.** Choose **Add new application → Custom Receiver**, name it Huddle, and give the receiver URL `http://192.168.40.29:5173/tv?receiver=1` (this computer's Wi-Fi address; an unpublished app may use http on the home network). Copy the **App ID**.
3. **Add your Chromecast as a test device.** Choose **Add new device** and enter its serial number (Google Home app → the Chromecast → Settings → Device information, or on the device). Wait about 15 minutes until it says *Ready for testing*, then unplug the Chromecast and plug it back in.
4. **Tell the app.** Put `VITE_CAST_APP_ID=<the App ID>` in `.env.local`. It is a public ID, not a secret.
5. **Run both dev servers:**
   - `npm run dev -- --host 0.0.0.0`: http on port 5173, which the Chromecast loads.
   - `npm run dev:https`: https on port 5443 with a self-signed certificate. Browsers only cast from a secure page.
6. **On the Android phone, use Chrome.** Open `https://192.168.40.29:5443`. The first time, Chrome warns about the certificate; choose *Advanced → Proceed*. Host a quiz, tap **Show on TV → Cast to a TV** and pick the Chromecast.

If the computer's Wi-Fi address changes, update the receiver URL in the Cast console (or reserve the address in the router). The receiver is the `/tv` page itself (`src/lib/cast.ts`): it sends its code to the phone over Huddle's own Cast channel, and the phone pairs it.

---

## Deploying

```powershell
npm run build          # the site → dist/
npm run build:server   # the API + static server → dist-server/index.mjs
npm start              # serves dist/ and /api on PORT
```

Set the server variables from [Configuration](#configuration) on the host. Audio and pictures are served from Supabase Storage, so the server keeps no state of its own.

`npm start` also reads `.env.local` (and `.env`) from the project folder, so the same file works for `npm run dev` and `npm start`; variables set on the host take priority. After changing `.env.local`, restart the server (and run `npm run build` again if you changed a `VITE_` value — those are built into the page).

`/api/health` shows whether each key is *present*, not whether the provider accepts it. If the Study Guide says "The AI key was refused by DeepSeek", either the key is invalid or disabled, or an old key is set as a Windows (or host) environment variable, which wins over `.env.local`. Check with `[Environment]::GetEnvironmentVariable('DEEPSEEK_API_KEY','User')`, remove any stale value, and restart from a fresh terminal.

**Check the setup:** open `/api/health` on the running site (for example http://127.0.0.1:5173/api/health). It shows which services have keys — `true` or `false` only, never a value. If `studyGuideAI` is `false`, the Study Guide falls back to the built-in helper.


### Render (the chosen host)

The app runs on [Render](https://render.com) as one always-on Node web service, from `render.yaml` in this repository. Every push to `master` builds and deploys by itself. Vercel would need the server split into functions, and its function responses are too small for the audio.

**Settings in `render.yaml`:**
- **Plan:** `0.5c-512mb` (always on; the free plan sleeps and takes about a minute to wake).
- **Region:** `oregon`, next to the Supabase project (AWS us-west-2). It can't be changed later.
- **Build:** `npm ci && npm run build && npm run build:server` (Render installs devDependencies, since it sets `NODE_ENV=production` only at runtime).
- **Start:** `npm start`, on the `PORT` Render gives. **Health check:** `/api/health`.
- **Node:** `.node-version` (24).

**First time (about 15 minutes):**
1. Sign in at render.com with GitHub and allow it to read `Roberadesissaii-arc/bible-study`.
2. **New → Blueprint**, pick the repository. Render reads `render.yaml` and asks for each key. Copy them from `.env.local` (same names). Never set `SUPABASE_DB_URL`, `CINEMA_ALLOW_PAID` or any other key on the host; they are for this computer only.
3. Paid features: leave `ELEVENLABS_API_KEY`, `FISH_API_KEY` or `XAI_API_KEY` empty to switch that feature off for visitors.
4. Create. The first build takes a few minutes (the site is about 515 MB, mostly pictures).
5. Open `https://<name>.onrender.com/api/health`: `studyGuideAI`, `storage` and `sharedLimits` should be `true`.
6. **Supabase → Authentication → URL Configuration:** set the Site URL to the Render address (or your domain) and add it under Redirect URLs, so sign-in comes back to the site.
7. **Your own domain (optional):** Render → the service → Settings → Custom Domains, then add the DNS record it shows. https is included. Add the domain in Supabase too (step 6).

**Phone notifications:** add `VITE_VAPID_PUBLIC_KEY` on Render (from `.env.local`; it is public). Apply the push migration (`supabase/pending/20261204000000_push_notifications.sql`, see `CLAUDE.md`). Then, after a new teaching is live, announce it from this computer with `npm run push -- --teaching <id>` (or `npm run push -- --topic updates --title "…" --body "…" --url "/"`). People turn notifications on in Profile; on iPhone after adding the app to the Home Screen.

**After that:** commit and push to `master`; Render deploys it. Changing a `VITE_` value needs a new deploy (Manual Deploy → Deploy latest commit), because those are built into the page. `npm start` reads `.env.local` only when it exists, so on Render the dashboard values are used.

**Checked locally (1 Dec 2026):** a fresh clone of `master` with no `.env.local` built with exactly these commands and served `/`, `/plans`, the manifest, covers, teaching pictures, `sw.js` and Bible data on `PORT=10000`; `/api/health` answered with every service `false`, as expected without keys.

---

## Known limitations

- One edition (WEBP); other editions are structurally supported but not shipped.
- Bible Cinema: Joshua 2 is in production (script and reference remix only); the words of its four approved reference takes still need confirming. Daniel 1–12 are published.
- Only Daniel 3 has a recorded Scripture Audio narration; other chapters use the device's voice.
- The Cinema database records migration is in `supabase/pending/` and not yet applied to production.
- `.data/` (the Cinema ledger, approvals and renders) and `assets/` (original artwork and reference audio) are git-ignored and exist only on the original computer. See `CLAUDE.md` §5 before running any paid generation elsewhere.
- Maps are schematic; guides cover seven books and have not had an outside scholarly review.
