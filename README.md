# Bible Study

A local-first Bible-study workspace: slow reading, cross-referencing, personal notes, guided plans, and small-group preparation. The interface is the Bible counterpart to the LIMN desktop workspace (floating black rail, framed light workspace, wide hero with a two-card stack). The working name lives in [`src/brand.ts`](src/brand.ts); the single accent colour (pink, `#FD1843`) lives in [`src/styles/tokens.css`](src/styles/tokens.css) (`--accent`).

```powershell
npm install
npm run dev          # http://127.0.0.1:5173
npm run check        # typecheck + lint + unit tests + production build
npm run preview      # serve the production build on :4173
npm run e2e          # browser journey against the production build (see below)
npm run import:web   # re-import the Bible text from eBible.org (repeatable)
```

Stack: Vite + React 19 + TypeScript + react-router, plain CSS tokens, Vitest. No server is required; everything is static files plus `localStorage`.

## Routes

| Destination | Route |
| --- | --- |
| Overview | `/` |
| Bible Reader | `/read` → last position or Hebrews 11 · `/read/:book/:chapter` · `/read/:book/:chapter/:verses` (e.g. `/read/hebrews/11/1-3`; `?to=16:8` for cross-chapter ranges, `?ed=` for non-default editions) |
| Study Plans | `/plans` · `/plans/:planId?session=` |
| Study Studio | `/studio` (`?focus=<cardId>` when arriving from the Reader) |
| Notes & Saves | `/notes?tab=notes|highlights|bookmarks` |
| Bible Library | `/library?tab=books|people|scenes|family|glossary|topics` · `/library/:book` (guides for Genesis, Psalms, Mark, John, Acts, Romans, Hebrews) · `/library/family?t=<tree>&p=<person>` (8 family trees) · `/library/tools/planner|compare|names` (reading planner, compare people, name meanings) |
| Maps & Timelines | `/atlas?j=<id>` (10 journeys) · `/atlas?tab=timeline` (Hebrews 11 sequence) |
| Practice & Review | `/practice` |

The Reader is the active rail item for every `/read/...` link. Search is `Ctrl/⌘+K` (or `/`); the passage picker is the Bible pill in the top bar; **Study Guide** (top right) is the local guide described below.

## Bible text and provenance

* **Edition:** World English Bible, 66-book protocanon edition (**WEBP**), eBible.org id `engwebp`, public domain ("World English Bible" is a trademark of eBible.org; the text must not be altered and still called WEB).
* **Source:** `https://ebible.org/Scriptures/engwebp_usfm.zip` (USFM). The importer ([`scripts/import-webp.mjs`](scripts/import-webp.mjs), parser in [`scripts/usfm.mjs`](scripts/usfm.mjs)) downloads the archive, records its SHA-256, parses every book, and **fails** on a missing book, wrong chapter count, broken chapter sequence, or leftover markup.
* **Validated result:** 66 books, 1,189 chapters, 31,103 verse numbers, no gaps in verse sequences. A handful of verses carry only a publisher footnote (text-critical omissions such as Acts 8:37); they are preserved as the publisher gives them. Output: `public/data/web/<BOOK>.json` (layout-preserving: prose, poetry, psalm superscriptions, publisher footnotes), `src/data/verse-counts.json`, `src/data/web-manifest.json` (source URL, edition id, hash, counts).
* Strong's-number markup in the USFM is dropped; the words are untouched. Footnotes are shown as the publisher's, not ours. Section headings and psalm superscriptions render as the publisher supplies them, and are labelled as such.
* Editions are registered by metadata + data path in [`src/lib/corpus.ts`](src/lib/corpus.ts) (`EDITIONS`); verse counts/book lists are per edition. The compare/edition control appears only when a second edition exists. **No Amharic edition is included**: I could not verify a specific edition and its reuse terms from here, so adding one is left as a deliberate follow-up (it also needs an Ethiopic-capable font and `lang="am"` metadata).

All quoted Scripture in the UI (cards, search, plans, map, practice, Study Guide) is read from this corpus at display time. Authored material (cross-reference reasons, guides, prompts, glossary) is original prose and is labelled "Study aid · not Scripture", "Close reading", "Interpretive notes" or "Application" so it is distinguishable from the text.

## What is persisted (all on this device, `localStorage` keys `bible-study.v1.*`)

| Key | Contents |
| --- | --- |
| `prefs` | text size, verse numbers, focus mode, line length, edition |
| `reading` | last reading position (chapter or selected range) and recently opened |
| `library` | notes (title, text, tags, verse range), highlights, bookmarks |
| `plans` | per-plan start time, completed sessions, reflections (independent of everything else) |
| `practice` | attempts (correct/incorrect, tries), private reflections, saved-verse review state |
| `studio` | all studies (cards, links, labels, pan/zoom), the active study, soft-deleted studies |

Selection and scroll are not stored; a selection lives in the URL. Stores are read synchronously before the first render, so restoring happens before any write and an empty scene can never overwrite a saved one. An unreadable payload is copied to `…corrupt-<timestamp>` instead of being replaced. "Export my data" (Notes & Saves) downloads everything as JSON; studies export to Markdown, a printable view, or a small-group handout (private notes are left out unless included). Undo/redo history is in memory and not persisted.

## Study Studio behaviour

* Adding from the Reader/Study Guide **appends** to the current study (duplicates are not added). A study is created only if none exists; "New study" and "Hebrews 11 — By Faith" always make a **new** study; deleting is soft ("Recently deleted", restorable). Personal notes are never touched by templates.
* Personal connections (dashed pink) and published cross-references (solid grey) are visually and textually distinct; labels are readable in the inspector and in the Outline view. The Outline view and arrow keys on a focused card are the mouse-free way to inspect and move cards.
* Assistant actions are scoped to the study that was current when the command was issued and go through the same store/undo path as manual edits.

## Study Guide (AI)

The header button opens a tall panel on the right. It works like the LIMN assistant: one model turn per request through a server route, and the browser runs the tools.

- **Server:** `server/guide-api.ts` is mounted by Vite (dev and preview) at `POST /api/guide`. It reads `DEEPSEEK_API_KEY` (and optional `DEEPSEEK_MODEL`) from `.env.local`, so the key never reaches the page. It allows same-origin requests only, rate-limits each client, rebuilds and checks every message, and only passes through allowed tools. Replies stream back as JSON lines (thinking, text, then the finished message).
- **Tools** (`src/lib/guide/spec.ts`, run by `src/lib/guide/run.ts`): read a passage, search the Bible, a person's profile, draw a family, connect two people through the family data, draw a diagram, open a page, add passages and people to the current study (optionally auto-connected), save a note, and show a journey.
- **Without the AI** (no key, offline or busy), `src/lib/guide/local.ts` understands common requests and runs the same tools.
- Quotes always come from the installed WEB text; private notes are never sent.

## Tests

* `npm test` — Vitest (28): reference parsing (Hebrews 11, Heb 11:1–3, Jn 3:16, 1 Cor 13, one-chapter books, cross-chapter ranges, invalid input), corpus structure and spot checks against the imported source text, exact verse-range retrieval, every authored reference resolves, practice answers are grounded in the cited wording, plan progress derivation, study persistence/recovery after a simulated refresh, safe appends, undo/redo, soft delete, template, private-note handling.
* `npm run e2e` — drives the **production build** in headless Edge via `puppeteer-core` with a disposable browser context and writes screenshots to `docs/screenshots/`. Start Edge first so it can attach:
  `msedge --headless=new --remote-debugging-port=9333 --user-data-dir=%TEMP%\bs-edge --no-first-run about:blank` (or set `BROWSER_URL` / `BROWSER_PATH`). It covers the Hebrews 11 journey, refresh recovery, plans, search, deep links, drag/undo/keyboard/connect/outline/handout/soft-delete, accessibility basics, and 1440×900, 1024×768, 768×1024, 390×844 layouts.

## Known limitations

* One edition (WEBP). Amharic and comparison are structurally supported but not shipped.
* The Acts 16 map is a schematic: points use approximate modern positions of the ancient sites, no coastlines are drawn, and route lines are straight connectors in the text's order (the text does not give roads). Region markers are the centre of an area.
* Search indexes all 66 books in the browser on first use (~5 MB, a few seconds); results fill in as books load.
* Guides cover seven books; their attribution/date statements cite the biblical text or a named ancient witness, but they have not had an outside scholarly review.
* Notes are plain text. Data lives in one browser profile; clearing site data removes it (use Export).
* Print uses the browser print dialog on a plain-text rendering of the study; it was not exercised in headless runs.

## People and journeys

* **People** (`src/content/characters.ts`, `characters-more.ts`, `characters-extra.ts`, `characters-twelve.ts`, `profiles.ts`): 91 people with portraits (`assets/characters` → `node scripts/people.mjs` → `public/people`), a short factual bio, key passages, the verse ranges where they speak (tests confirm each range contains their words), and an imagined first-person retelling that the UI always labels as not Scripture, plus a profile (name meaning, family, era, places, a life timeline with passages, lessons and connected people). To add someone: drop the portrait in `assets/characters`, map its file name in `scripts/people.mjs`, run it, then add entries to both files (tests check passages, speech evidence and links). They appear in Library → People and `/library/people/:id`, as "who is speaking" markers and "People in this chapter" in the Reader, as portraits in the Hebrews 11 timeline and journey picker, and as person cards in Study Studio. In the Reader, names of people with a page are linked (rules in `src/content/names.ts`) and hovering shows a profile card; the side panel also shows who wrote each book (`src/content/authors.ts`).
* **Scenes** (`src/content/scenes.ts`): 53 illustrated scenes (81 images, some scenes have extra views) in three groups — parables, the prophets’ visions and Revelation. Originals live in `assets/scenes/<id>.png` (`<id>-2.png` = extra view); `node scripts/scenes.mjs` builds `public/scenes`. Unused near-duplicates and montage sheets are kept in `assets/scenes/unused` and not published. Scenes appear in Library → Scenes, `/library/scenes/:id`, the Reader’s “Picture this” panel for matching chapters, and on Isaiah’s and Daniel’s pages.
* **Journeys** (`src/content/journeys.ts`): Abraham, Jacob, the Exodus, Joshua, Samson, David fleeing Saul, Elijah, Jonah, Peter and Paul to Philippi, each on an illustrated map generated with xAI `grok-imagine-image-2.0` (`node scripts/generate-images.mjs <id>`, key in `.env.local`). Coastlines in the art are artistic, so stops are placed by hand against recognisable features and labelled approximate; debated sites are marked as regions.

## Family trees and tools

- `src/content/family.ts` holds every family link (parent → child, marriage, relative). Each link cites the passage that states it, and `tests/family.test.ts` checks that every passage exists in the corpus. People without a page use ids that start with `x-`. A `gap` link means "generations later", and `CONTINUES` adds a chip that jumps to another tree.
- `src/lib/familyLayout.ts` positions the cards. A person with one marriage is drawn beside their spouse. A person with several marriages gets a row of spouses, with each spouse's children under them.
- The reading planner uses per-chapter word counts in `src/data/word-counts.json`. If the text is re-imported, run `node scripts/wordcounts.mjs` to rebuild them.
