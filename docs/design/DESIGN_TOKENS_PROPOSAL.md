# Design tokens: consolidation proposal (Bible Ever)

Status: **proposal, for the owner's review.** Nothing in this document is applied yet. It standardises the light theme that exists today (pink `#FD1843`, charcoal, Geist / Instrument Serif / Source Serif) — no new colours, no dark mode, no redesign.

## 1. Where things stand (measured 4 Dec 2026, `src/styles/*.css` outside `tokens.css`)

| | Distinct values | Declarations | Through a token |
| --- | --- | --- | --- |
| Hex colours | 159 | 739 | — (2,090 `var()` uses exist, mostly `--accent`, `--ink*`, `--surface*`) |
| `rgb()/rgba()` colours | 186 | 673 | — |
| Font sizes in px | 43 (6 px … 64 px, plus 115 `clamp`/`em`) | 938 | 0 (there is no type scale) |
| Font weights | 18 (400 … 800, e.g. 520, 550, 560, 580, 620, 640, 650, 660, 680) | 437 | 0 |
| Corner radii in px | 28 (1 px … 36 px, plus `999px`) | 795 | 8 (`--radius-card` 5×, `--radius-ctl` 3×) |
| Box shadows | 181 | 336 | 73 (`--shadow-card`, `--shadow-pop`) |

What that looks like in practice:

- **Charcoal has 32 spellings** (160 uses): `#151515` 23×, `#141414` 11×, `#1b1b1b` 11×, `#161616`, `#111`, `#1a1a1a`, `#0e0e0e`, `#0d0d0d`, `#2a2a2a`, `#2b2b2b`, `#262626`, `#222`, `#333`, `#3a3a3a`… while `--graphite` (`#141414`) and `--graphite-2` (`#1f1f1f`) exist.
- **Pink has 26 variants** (55 uses): the accent written out as `#fd1843` 7× instead of `var(--accent)`; light pinks for text on dark (`#ff8aa1` 12×, `#ffb3c2`, `#ff9db1`, `#ff6b8a`, `#ff5a7a`…); deep pinks (`#8f0020`, `#e5103a`, `#d40d35`).
- **78 light greys** (150 uses) beside the five grey tokens.
- **Off-brand colours** (the owner's rule: no blue, orange or green accents):
  - blue `#2f6fde` in the Study Guide's circle-and-pen tools (`ai-panel.css` `.ai-circled`, `.ai-tool.on`, `.ai-ink-dot`; the pen stroke in `UserInk.tsx`);
  - green for "correct" in Practice (`more.css` `.q-opt.right`, `.q-order … .right`, `.q-feedback.right`: `#1d8a55` on `#e3f1e9`) and in the Study Guide (`.ai-live` `#138a4f`, `.ai-step-head .ok` `#1a9a5c`).
- Radii cluster without a rule: 2–4 px (bars), 6–10 (small chips), 12–14 (controls), 16–18 (inner panels), 20–28 (cards, players, sheets), 999 (pills).

The cost is what the owner keeps catching by eye: sibling cards with slightly different corners, a chip one weight heavier than its neighbour, two charcoals side by side. It also makes every future change (and any dark theme later) touch hundreds of literals.

## 2. Proposed tokens (added to `tokens.css`; the existing names stay)

### Colour

Keep every current token. Add only names for colours that are already in use, so code can point at them:

| Token | Value | Replaces |
| --- | --- | --- |
| `--graphite` (exists) | `#141414` | `#141414`, `#151515`, `#161616`, `#111`, `#0e0e0e`, `#0d0d0d` — the dark card / player / hero |
| `--graphite-2` (exists) | `#1f1f1f` | `#1b1b1b`, `#1a1a1a`, `#222` — raised surface on dark |
| `--graphite-3` | `#2a2a2a` | `#2a2a2a`, `#2b2b2b`, `#262626`, `#333` — chips and hairlines on dark |
| `--on-dark` | `#ffffff` | text on dark |
| `--on-dark-2` | `rgba(255,255,255,.72)` | secondary text on dark (today .6–.85 in a dozen steps) |
| `--on-dark-3` | `rgba(255,255,255,.5)` | tertiary text on dark |
| `--accent-on-dark` | `#ff8aa1` | pink text on charcoal (`#ff8aa1`, `#ffb3c2`, `#ff9db1`, `#ff6b8a`…; contrast-checked ≥ 4.5:1 on `#141414`) |
| `--accent-deep` | `#8f0020` | the deep pink used in gradients and pressed states |
| `--success` | *owner's choice, see §4* | Practice "correct", Study Guide "live" / "done" |
| `--danger` (exists) | `#b3261e` | errors |

The accent itself stays one value (`--accent`, `--accent-ink`, `--accent-fill`, `--accent-soft`, `--accent-tint` as today), and literal `#fd1843` becomes `var(--accent)`.

### Type

A ten-step scale built from the sizes already used most (12, 13, 14 and 11.5/12.5 account for half of all declarations). The Reader's Scripture size stays a reader setting, outside this scale; inputs stay 16 px (iPhone doesn't zoom).

| Token | Size | Today's values it absorbs | Typical use |
| --- | --- | --- | --- |
| `--fs-2xs` | 11 px | 9.5, 10, 10.5, 11 | eyebrows, uppercase labels, tags |
| `--fs-xs` | 12 px | 11.5, 12 | meta lines, chips |
| `--fs-sm` | 13 px | 12.5, 13 | secondary text, buttons |
| `--fs-md` | 14 px | 13.5, 14, 14.5 | body text in cards |
| `--fs-base` | 16 px | 15, 15.5, 16, 16.5 | body, inputs |
| `--fs-lg` | 18 px | 17, 17.5, 18, 18.5, 19 | card titles |
| `--fs-xl` | 22 px | 20, 21, 22, 23 | section titles |
| `--fs-2xl` | 28 px | 24–29 | page sub-heads |
| `--fs-3xl` | 34 px | 30–38 | page titles (today 31 px on phones) |
| `--fs-display` | `clamp(40px, 5vw, 64px)` | 40–64 | heroes |

Weights: **400 regular, 500 medium, 600 semibold, 700 bold** (`--fw-*`). Today's 520–560 become 500, 580–660 become 600 (650 is the second most common weight, so this is the most visible step), 680–800 become 700.

### Radius

| Token | Value | Absorbs | Use |
| --- | --- | --- | --- |
| `--r-xs` | 4 px | 1–5 | progress bars, marks |
| `--r-sm` | 8 px | 6–10 | small tiles, thumbnails |
| `--r-md` | 12 px (= `--radius-ctl`) | 11–14 | inputs, menu items, small buttons |
| `--r-lg` | 16 px | 15–18 | inner panels, quote cards |
| `--r-xl` | 20 px | 20–22 | players, sheets, tab bar |
| `--r-2xl` | 24 px (= `--radius-card`) | 24–28 | cards, heroes |
| `--r-pill` | 999 px | 999, 9999 | pills, round buttons |

### Shadow

Three levels: `--shadow-card` (exists), `--shadow-raise` (new: floating pills and round buttons over pictures, ~40 of today's 181 variants) and `--shadow-pop` (exists: menus, dialogs). Coloured glows (the pink play button) stay local.

## 3. How to apply it without breaking anything

1. **Add the tokens** to `tokens.css`. No visual change.
2. **Exact swaps** (a literal that equals a token: `#141414` → `var(--graphite)`, `12px` radius → `var(--r-md)`), file by file. No visual change; proven by a pixel diff of the e2e screenshots plus key pages at 1440, 1024, 768, 390 and 360.
3. **Snapping near-values** (15.5 → 16 px, 650 → 600, 22 → 20 px radius, `#151515` → `#141414`), one area at a time (Reader, Home, Library, Plans, Practice/Huddle, Studio, Guide), each with before/after screenshots for the owner. These are visible changes, so they need review.
4. **A drift guard:** a unit test that counts raw hex colours, px font sizes and px radii outside `tokens.css` and fails if the count rises, so the clean-up doesn't erode.

`huddle.css` (90 hex literals, its own TV-sized `--u` unit) and the Study Guide (`ai-panel.css`) are best done last, since they have the most bespoke styling.

## 4. Decisions for the owner

1. **Green for "correct"** in Practice and the Study Guide's "live" and "done" marks. Either keep a muted green as a status colour only (`--success`, never an accent), or show correctness with charcoal plus a check icon and pink for "missed". The rule "no green accents" doesn't settle whether a status colour counts.
2. **Blue in the Study Guide's circle and pen tools** → pink (`--accent`). Recommended; it's the clearest break of the brand rule.
3. **Weight snapping** (650 → 600 is the most visible step): approve it, or keep 650 as a fifth weight.
4. **Order:** start with the Reader and Home (most seen), or with the files that have the most literals (`shell.css`, `huddle.css`).

Dark mode stays out of scope. These tokens are what would make it cheap later.
