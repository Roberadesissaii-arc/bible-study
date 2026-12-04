# Bible Ever — UI/UX discovery and audit (4 Dec 2026)

Baseline: `master` at `56b9834` plus the owner's uncommitted plan-introduction work, served cloud-off (`bible-dev-local`, port 5175) and captured in headless Edge at 1440×900, 768×1024, 390×844 and 360×780 (11 routes each, 44 screenshots). Design fixes live on branch `design/ui-ux` in the worktree `../bible-study-design`; nothing is committed or deployed.

## 1. What Bible Ever is

A Scripture-first study app (Vite, React 19, TypeScript, react-router 7, plain CSS, Supabase). The World English Bible is the centre; everything else hangs off a passage:

- **Read** — Reader with a two-tab listen area (Scripture Audio: one narrator, verse-synced; Bible Cinema: dramatized episodes), study side panel (author, people in the chapter, cross-references), notes, highlights, margin handwriting, follow-along.
- **Learn** — Study Plans (35 plans, lessons with narration and intros), Teachings (11 talks with a player), Podcasts (coming soon), Practice (questions, saved-verse review, 6 solo games, Huddle live quiz with TV/cast mode).
- **Explore** — Library (66 book guides, 97 people, 63 scenes, family trees, names, glossary, tools), person pages, Maps & Timelines (12 journeys, 6 timelines).
- **Make** — Study Studio canvas (cards, links, ink, Auto-connect) with Study together (live, shared, presence).
- **Assist** — Study Guide (DeepSeek), opt-in, budget-limited, with tool policy.
- **Account** — Profile/Settings (`/me`), notifications, System check, legal pages, account deletion.

## 2. Application map

| Route | Purpose | Reached from |
| --- | --- | --- |
| `/` | Home: continue reading, plan of the day, person of the day, verse, books, practice, Studio | rail / tab bar |
| `/read/:book/:chapter/:verses?` | Reader + listen modes + study panel | everywhere (passage pill, links) |
| `/plans`, `/plans/:id` (+ `?view=teachings|podcasts`) | Plans, lessons, teachings | rail / tab bar "Plans" |
| `/library` (+ `/people/:id`, `/scenes/:id`, `/family`, `/tools/:tool`, `/:book`) | Encyclopedia | rail / tab bar |
| `/notes` | Notes, highlights, bookmarks | rail / tab bar |
| `/practice` (`?tab=games|huddle`), `/play`, `/play/:id`, `/tv` | Practice, games, Huddle | rail; Home shortcuts on phones |
| `/studio`, `/studio/:id` | Canvas, Study together | rail (not on phones) |
| `/atlas` | Maps & Timelines | rail (not on phones) |
| `/me`, `/check`, `/privacy`, `/terms`, `/admin` | Account and system | sliders icon (phones), Settings |

Shell: desktop has a dark icon rail (8 destinations) + a floating top bar (passage pill, breadcrumb, history, settings, search, Study Guide). Tablet (601–1023) swaps the rail for a drawer (hamburger). Phones (≤600) get a floating 5-tab bar (Home, Read, Library, Notes, Plans) and a slim top bar.

## 3. The existing design system

- **Tokens** (`src/styles/tokens.css`): one accent `#FD1843` with AA-safe variants (`--accent-ink`, `--accent-fill`), neutral greys, graphite `#141414`, two radii, two shadows, three fonts (Geist UI, Instrument Serif italic accents, Source Serif 4 for Scripture), measured font fallbacks to stop layout shift. Light only (`color-scheme: light`); there is no dark theme.
- **Shared components**: `Select` (styled listbox), `Dialog`, `ContextMenu`, `ScrollArea` (hidden scrollbar + fade + "more" arrow), `Toast`, `ViewSwitch`, `BookCover`, `NameLink` hover cards, `ListenModes`/`DramaPlayer`/`CinemaPlayer`, skeletons for Cinema, listen data and pages.
- **Recurring patterns**: dark "hero" cards with a painted image and a serif accent word; white rounded cards on a `#f4f4f4` canvas; pill segmented controls; the Notes-style filter panel reused on Plans/Teachings/Notes.
- **Drift** (measured across 26 CSS files, ~525 KB):
  - 167 distinct hard-coded hex colours (755 uses); 21 shades of near-black (`#0d0d0d`…`#2b2b2b`) where tokens define two.
  - 20+ border radii (2, 3, 4, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30 px, 999); the two radius tokens are used 8 times in total.
  - 43 distinct pixel font sizes; no type scale tokens.
  - Phone rules are centralised in `phone.css` (good), but tablet rules are scattered per file.

## 4. Audit — strengths

- Strong, recognisable identity: pink + charcoal, painted imagery, serif accent words. It already looks like one product.
- Very careful engineering for perceived performance (font fallbacks, skeletons sized to the real content, lazy routes, 527 kB main script).
- No horizontal overflow on any of the 44 baseline captures; equal-height sibling cards are respected almost everywhere.
- Accessibility basics are in place: global `:focus-visible` ring, contrast-tuned accent variants, aria-labels on icon buttons (0 unnamed buttons found), reduced-motion handling (33 rules).
- Phones were designed, not just shrunk: tab bar, sheets, Outline-first Studio, safe areas.

## 5. Audit — problems, ranked by user impact

**P1 — Scripture is below the fold in the Reader.** The listen card (title, summary, big play button, waveform, credits) sits above the text. Measured first-verse position: 690–770 px from the top at every size. At 390×844 only one or two lines show above the tab bar; at 1024×768 none. A reader arriving for the text has to scroll past media every chapter. This contradicts "the Bible is the centre". (Screenshots: `390-read_JHN_3.png`, `1440-read_JHN_3.png`.)

**P1 — The product has three names.** `<title>` and manifest say "Bible Study", the home-screen name and rail wordmark say "Bible", the passage pill says "Bi Bible", the Home subtitle starts "Bible Study ·", and the legal pages and Profile say "Bible Ever". Owner decision needed before changing.

**P2 — Library hero collage had empty cells (fixed on `design/ui-ux`).** The wide tile used `span 2` and couldn't fit row 1, leaving a hole top-right and a half-empty third row. At 1024 the stats also wrapped "Guides" onto its own line with a stray divider (fixed).

**P2 — Person page on phones.** The Previous/Next pills sit over the face, and the pink epithet ("Shepherd, poet and king") is cut by the edge of the portrait fade. (`390-library_people_david.png`.)

**P2 — Atlas map labels collide.** On Abraham's journey "Hebron (Mamre)" is hidden under "Bethel and Ai" and "Beersheba"; journey cards truncate every subtitle at 1440 ("to Haran and hom…").

**P2 — Redundant status signals on plan cards.** "Not started" chip + "0%" ring + "Start" button say the same thing three times; the view counter shows "0" everywhere in a fresh install.

**P2 — Numbers that disagree.** Practice says "93 passage-linked questions" and "0/87 attempted"; Home says 0/93. (Known; reflections aren't scored.)

**P3 — Tablet (768) top bar and Reader bar are crowded.** The reader toolbar wraps into two rows; search shrinks to "Search passages…".

**P3 — Small targets.** The Reader has 84 interactive elements under 32 px (verse numbers, footnote markers, panel buttons) — fine with a mouse, tight on touch.

**P3 — Token drift** (section 3) makes every new screen slightly different and makes a dark theme expensive.

**P3 — Practice tabs on phones** scroll so the first tab is cut mid-word ("w saved verses") with no fade.

## 6. Mobile evaluation

Navigation is good: the 5-tab bar is clear, Studio/Atlas are intentionally off phones, Profile is behind the sliders icon. Media works (players fit, Cinema cast row fixed earlier). The weak spot is reading: the listen card takes ~440 px of an 844 px screen before verse 1, and the person page's overlay controls compete with the portrait. Heroes are tall on every page (Home ~510 px, Library ~540, Huddle ~500), so first screens show little content.

## 7. Recommended design direction

Keep the identity (pink, charcoal, painted art, serif accents, Geist, Source Serif). Make it calmer and more consistent rather than new:

1. **Reader: text first.** Collapse the listen area into a compact player strip (≈64 px: play, title, mode switch, progress) above the text, expanding on demand; the big painted card moves to an "Episode" sheet. Scripture then starts ~250 px from the top on desktop, ~200 on phones.
2. **One token scale.** Radii 8/12/16/24/999, a 7-step type scale, surface/ink/line tokens for every grey; migrate file by file with pixel-diff checks (the phone.css on/off method already used).
3. **Dark theme only after (2)** — near-black `#0e0e0e` canvas, `#161616` cards, the same pink. With 167 raw colours today it would mean touching every file; with tokens it is one block.
4. **Shorter heroes on secondary pages** (Library, Practice, Plans) so the first screen shows the content, keeping the big hero on Home.
5. **One name** across title, manifest, wordmark and copy.

## 8. Implementation approach

1. Low-risk fixes that need no design decision (done: Library collage, Library stats wrap). Next candidates: person-page phone overlay, Practice tab fade, Atlas label collision.
2. Owner decisions: product name; Reader compact player (prototype first, on this branch, behind no flag).
3. Token consolidation (radii → greys → type), one stylesheet per commit, verified by screenshot diff at 4 sizes.
4. Then dark theme, then per-area polish in the order Shell → Home → Reader → Cinema/media → Plans/People → Studio/Huddle/Notes.

Files the owner is editing now (`Home.tsx`, `Plans.tsx`, `home3.css`, `phone.css`, `plans2.css`) are avoided until that work is committed, to prevent conflicts.

## 9. Reader prototype: text first (4 Dec 2026, branch `design/ui-ux`)

Approved by the owner, who also confirmed **Bible Ever** as the product name (to be used in design work; no app-wide renaming yet).

**What changed**
- The listen card can collapse to a **compact strip** above the text: play/pause, title, the waveform (click or arrow keys to seek), times, skip buttons (desktop), and the status line ("Part 2 of 5 · verse 7"). Bible Cinema keeps a visible "Dramatized" tag in the strip, and its disclaimer is still read by screen readers.
- **Full player** (a pill next to the Scripture Audio / Bible Cinema switch, in the switch's own container and height; an icon button on phones) collapses and expands it. It uses `aria-expanded` and `aria-controls`, and the choice is remembered (`listen.expanded` in `src/lib/listen.ts`).
- **Owner's review (4 Dec 2026):** the **full player is the default**; readers collapse it if they want. The compact strip keeps the chapter's picture behind it, under a shade, instead of plain charcoal.
- Both sizes are the same DOM switched by CSS (`.listen.is-compact` in `drama.css`), so expanding or collapsing never restarts or pauses playback.
- Scripture paragraphs use `text-wrap: pretty`, so lines don't end on a single orphaned word. The size, line height and reading width are unchanged.
- No new tokens and no dark theme; only the existing pink, charcoal and fonts.

**First verse on arrival with the strip** (top of verse 1 in px / lines of Scripture fully on screen, Genesis 1 and John 3)

| Viewport | Before | After |
| --- | --- | --- |
| 1440×900 | 820 / 2 · 760 / 3 | 445 / 12 · 442 / 12 |
| 1024×768 | 805 / 0 · 746 / 0 | 433 / 9 · 429 / 9 |
| 768×1024 | 818 / 5 · 758 / 7 | 451 / 16 · 448 / 16 |
| 390×844 | 765 / 0 · 693 / 2 | 359 / 11 · 356 / 11 |
| 360×780 | 786 / 0 · 693 / 0 | 359 / 9 · 356 / 9 |

The listen area goes from 426–583 px to 120 px (desktop) or 160 px (phones). Since the owner's review the full player is the default, so a chapter first opens as before (pixel-identical); these gains apply once a reader collapses it.

**Tested**
- Real playback in headless Edge at 1440, 1024, 768, 390 and 360 (30 checks each, all pass):
  - play, pause and seeking (mouse, touch and keyboard), with the verse highlight following;
  - expanding or collapsing while playing (same audio element, it keeps playing);
  - the size and resume position remembered after a reload;
  - next chapter;
  - Bible Cinema playing with its scene verses marked;
  - verse selection and highlighting.
- Layout shift while loading: in compact the first verse moves at most 3 px; the remaining score is the serif font swapping in, as in the old Reader.
- tsc, eslint, 841 unit tests, both builds, e2e 52/52.

**Not tested:** a real iPhone or Android phone, and the device voice speaking in headless Edge. Nobody listened to the audio; playback was measured, not heard.

## 10. Polish pass (4 Dec 2026, branch `design/ui-ux`)

- **Reader strip:** the compact strip has the full card's pink corner glow over the chapter's picture (brighter while playing). Its now-playing line keeps the part or scene title, "Verse 4" and Bible Cinema's load error, which had been hidden. The full player stays the default (owner, 4 Dec 2026).
- **Person page on phones (Previous/Next over the face, clipped subtitle):** no change on this branch. The owner's uncommitted work on `master` already rebuilds that layout: icon-only Previous/Next in the top bar, which keep their `aria-label`s, and the name and subtitle below the picture. Checked at 390 and 360 on David, Nebuchadnezzar and Ruth. A second fix here would conflict with it.
- **Atlas:** stops can nudge their label (`dy` in `journeys.ts`). Abraham's map has no overlapping labels at 1440, 1024, 768 or 390. The same crowding is still on Jacob, Joshua, David, Elisha and Samson (measured, not fixed): five to eleven stops sit inside southern Canaan on a whole-Near-East map. The lasting fix is a closer regional map for those journeys, rather than nudging each label.
- **Plan cards:** one progress signal per state (Start only / chip and ring / Completed), no bar, and the view count only above 0.
- **Practice totals:** Home counted all 93 questions and reflections as attempts; it now counts the 87 scored ones, like Practice. The Practice header names the 6 reflections.
- **Design tokens:** the proposal is in [DESIGN_TOKENS_PROPOSAL.md](DESIGN_TOKENS_PROPOSAL.md).

**Before merging this branch** (checked read-only, 4 Dec 2026):
- `master` has nothing new beyond the Reader commit already on it.
- `master`'s uncommitted work:
  - Plans merges cleanly.
  - Home has one conflict, the Practice shortcut line that the owner rewrote. Keep the owner's markup and use `GRADED.length` where it says `QUESTIONS.length`.
- `selfhost/arcellite` (5 commits ahead of the branch point) merges cleanly: `git merge-tree` shows no conflicts in the two shared files (`CinemaPlayer.tsx`, `drama.css`).
