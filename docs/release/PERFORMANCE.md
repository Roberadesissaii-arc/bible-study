# Bible Study: performance before and after

**Measured on 2 Dec 2026** on this computer, in headless Edge. Both builds were run back to back under identical conditions.

| | Build | Server |
|---|---|---|
| **Before** | commit `55731e9` (`dist-e2e`, cloud off) | the original production server (`dist-server` of `55731e9`) on port 3998 |
| **After** | the final code on branch `remediation/production-readiness` (`vite build --mode e2e`, cloud off, precompressed) | the final production server on port 3997 |

**Profiles:**
- *desktop:* 1440×900, no throttling.
- *mobile:* 390×844 touch, **slow 4G** (150 ms latency, 1.6 Mbit/s down, 750 kbit/s up) and **4× CPU slowdown**.

In both, the cache is disabled, so every load is a first visit. The script is `scratchpad/e2e/vitals2.mjs`, and the raw results are in `docs/release/evidence/vitals-final-{before,after}.json`.

- LCP and CLS come from the browser's own `PerformanceObserver`, read after the network is idle plus 1 s.
- Heap is `JSHeapUsedSize` after a forced garbage collection.
- These are **lab numbers from one run per page on one machine.** Real phones and networks differ. A ±10 % change on desktop is within run-to-run noise.

## Target
**LCP ≤ 2.5 s on the throttled phone: not met on any page measured.**

- *Closest:* the 404 page (2.50 s, 4 ms over), Profile (2.56 s), System check (2.75 s), Practice (2.85 s), Library (2.99 s).
- *Then:* Plans (3.37 s), Home (3.60 s), Studio (3.68 s), the Reader (3.80 s) and Notes (4.45 s).
- *Furthest:* Atlas (7.26 s).

Before, they were 7.0–25.8 s. Nothing here is rounded in the release's favour.

## Mobile, slow 4G and 4× CPU
| Page | Transferred (kB) | FCP (ms) | LCP (ms) | CLS | JS heap (MB) | DOM nodes |
|---|---|---|---|---|---|---|
| `/` | 2,363 → **1,223** | 6,892 → **2,532** | 12,456 → **3,600** ✗ | 0.052 → **0.001** | 4.1 → **4.1** | 926 → 927 |
| `/read/john/3` | 4,969 → **678** | 6,608 → **2,232** | 25,760 → **3,796** ✗ | 0.429 → **0.145** | 10.6 → **5.2** | 858 → 860 |
| `/library` | 1,658 → **724** | 6,648 → **2,204** | 7,584 → **2,988** ✗ | 0.000 → **0.000** | 4 → **4.1** | 1553 → 1553 |
| `/notes` | 1,672 → **715** | 6,608 → **2,232** | 9,056 → **4,448** ✗ | 0.004 → **0.003** | 3.6 → **3.6** | 421 → 421 |
| `/plans` | 1,475 → **517** | 6,684 → **2,208** | 8,184 → **3,372** ✗ | 0.188 → **0.001** | 4.3 → **4.3** | 2148 → 2148 |
| `/practice` | 1,411 → **453** | 6,636 → **2,216** | 7,636 → **2,848** ✗ | 0.000 → **0.000** | 3.8 → **3.8** | 702 → 702 |
| `/studio` | 1,772 → **831** | 6,712 → **2,284** | 8,576 → **3,684** ✗ | 0.000 → **0.000** | 3.5 → **3.6** | 470 → 470 |
| `/me` | 1,316 → **419** | 6,660 → **2,276** | 6,960 → **2,560** ✗ | 0.000 → **0.006** | 3.4 → **3.5** | 355 → 387 |
| `/check` | 4,452 → **520** | 6,644 → **2,248** | 7,612 → **2,752** ✗ | 0.447 → **0.007** | 9.4 → **4.1** | 549 → 547 |
| `/atlas` | 2,358 → **1,288** | 6,652 → **2,324** | 12,468 → **7,256** ✗ | 0.001 → **0.000** | 4.1 → **4.1** | 802 → 802 |
| `/no-such-page` | 2,363 → **412** | 6,616 → **2,204** | 12,468 → **2,504** ✗ | 0.023 → **0.000** | 4.3 → **3.4** | 926 → 303 |

✓ / ✗ = LCP within 2.5 s or not.

## Desktop, 1440, no throttling
| Page | Transferred (kB) | FCP (ms) | LCP (ms) | CLS | JS heap (MB) | DOM nodes |
|---|---|---|---|---|---|---|
| `/` | 2,323 → **1,394** | 272 → **240** | 272 → **240** | 0.004 → **0.015** | 4 → **4** | 910 → 911 |
| `/read/john/3` | 4,969 → **847** | 124 → **128** | 540 → **496** | 0.038 → **0.037** | 10.5 → **5.2** | 857 → 859 |
| `/library` | 1,658 → **724** | 112 → **128** | 428 → **444** | 0.000 → **0.000** | 3.9 → **4** | 1552 → 1552 |
| `/notes` | 1,672 → **715** | 104 → **140** | 436 → **476** | 0.019 → **0.022** | 3.5 → **3.5** | 420 → 420 |
| `/plans` | 1,633 → **678** | 120 → **132** | 488 → **500** | 0.000 → **0.000** | 4.2 → **4.2** | 2147 → 2147 |
| `/practice` | 1,411 → **453** | 124 → **132** | 424 → **448** | 0.000 → **0.000** | 3.7 → **3.8** | 701 → 701 |
| `/studio` | 1,864 → **924** | 120 → **124** | 436 → **476** | 0.000 → **0.000** | 3.4 → **3.5** | 469 → 469 |
| `/me` | 1,316 → **419** | 132 → **112** | 448 → **432** | 0.000 → **0.000** | 3.3 → **3.4** | 354 → 386 |
| `/check` | 4,452 → **520** | 116 → **116** | 432 → **436** | 0.000 → **0.000** | 9.3 → **4** | 545 → 546 |
| `/atlas` | 2,358 → **1,288** | 112 → **132** | 480 → **512** | 0.000 → **0.000** | 4 → **4** | 889 → 889 |
| `/no-such-page` | 2,363 → **412** | 112 → **144** | 196 → **460** | 0.000 → **0.000** | 4.2 → **3.3** | 922 → 302 |

## Home layout shift by time of day
Mobile profile; the page clock is set to each hour, because the greeting and the daily items follow it. Script: `scratchpad/e2e/lcp-probe.mjs`.
```
== before home @8h: CLS 0.0634 LCP 12168 img
== before home @14h: CLS 0.2822 LCP 12144 img
== before home @20h: CLS 0.0559 LCP 11324 img
== after home @8h: CLS 0.0622 LCP 3364 img
== after home @14h: CLS 0.0628 LCP 3312 img
== after home @20h: CLS 0.0540 LCP 3304 img
```
Before, Home's CLS reached **0.28** at 14:00. After, it is **0.054–0.063** at every hour tried, below the 0.1 "good" threshold.

## Bundle
| | Before | After |
|---|---|---|
| Main script (`index-*.js`) | 509,750 B raw / 166,757 B gzip | 558,794 B raw / 183,881 B gzip (**+49 kB raw, +17 kB gzip: a regression**, from the listening loader, the Guide policy, the error boundary and moved chunk boundaries) |
| Bible Cinema metadata | `cinema-*.js` 1,851,169 B, loaded by the Reader | **gone from the bundle** |
| Scripture Audio metadata | `dramas-*.js` 1,129,409 B, loaded by the Reader | **gone from the bundle** |
| Per-chapter listening files | – | `listen/index.json` 1,475 B; 276 chapter files, the largest 43,651 B (Hebrews 1); the Reader fetches its chapter and the next |

## What changed
- **Per-chapter listening data** (`server/listen-plugin.ts`, `src/lib/listenSplit.ts`, `src/lib/listenData.ts`). The Reader used to download about 3 MB of metadata for every chapter; now it downloads about 1.5–90 kB. The owner's generators and source files are unchanged. A test checks that all 1,189 chapters resolve to the same drama and episode as before.
- **The largest image first.** The chapter picture and the Home cover load with high priority, a `srcset` (640w thumbnail on phones) and `preload()`.
- **Fewer layout shifts:**
  - a metric-matched fallback for Geist, the UI font (`size-adjust` 100.7 %, ascent 100.3 %, descent 29.8 %), plus the earlier serif fallback;
  - a listening placeholder with the player's real height and footer;
  - the scroll-arrow strip.
- **Brotli and gzip copies** of every built file are served with long cache headers (phase 2).

## Regressions and costs
- **Main script +17 kB gzip:** see the Bundle table above.
- **Desktop FCP and LCP:** most pages are 10–40 ms slower on the desktop profile, for example `/notes` LCP 436 → 476 ms and `/studio` 436 → 476 ms. That's within noise at these sizes, but consistent in direction. The likely cause is one more round trip for the lazy page chunk, since every page except Home is now a lazy route.
- **The 404 page** isn't comparable: before, an unknown address showed Home (no real 404), so its LCP was Home's.
- **Reader CLS on mobile is 0.145, above 0.1.** John 3 has no recording, so after loading, the narration player is replaced by the shorter device-voice card. Chapters with a recording measured 0.02–0.08 (Psalm 23, Ruth 1, Hebrews 11) in earlier runs.
- **Memory** is unchanged everywhere except the Reader and `/check`, where it halved: about 10 MB → 5 MB, because the 3 MB of metadata is no longer parsed.

## What would be needed to reach 2.5 s
On this profile, about 1.5 s of every phone load is network latency and the initial script. That's 4 round trips at 150 ms, plus about 180 kB of gzipped JS at 1.6 Mbit/s, which is about 0.9 s. Options, none done here because each changes the design or the hosting:
1. Server-render or pre-render the first screen of Home and the Reader, so the hero text and image don't wait for JavaScript.
2. Serve the images from a CDN with AVIF and `Cache-Control: immutable`; Render serves them from one region.
3. Split the main script further: the shell, the router and the Supabase client load on every page.
4. Give the Reader's chapter picture smaller crops.

Atlas (7.3 s) is dominated by its map image and needs its own look.
