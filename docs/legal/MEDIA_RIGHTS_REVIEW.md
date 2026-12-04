# Media rights review. Owner decisions needed

> Not legal advice. Each row says what the project records show and what has to be confirmed **against the provider's current terms for the plan that was active when the item was made**. Nothing here assumes that free-tier output may be used publicly or commercially. Reviewed 3 December 2026 against the providers' public help pages and terms (sources at the end).

## Release decision for this version

| Media | Made with (plan) | Where it is used | Finding | In this release |
|---|---|---|---|---|
| Bible text | World English Bible (eBible.org `engwebp`), public domain; "World English Bible" is a trademark | everywhere | shown unaltered and named WEB; tests check every recorded verse word for word | **Released** |
| Fonts | Geist, Source Serif 4, Caveat, Instrument Serif (SIL OFL) | everywhere | open licence | **Released** |
| Bible Cinema voices and sound effects | ElevenLabs, paid plans | Cinema episodes | ElevenLabs: content made during a paid subscription may be used commercially, and keeps that licence after the plan ends | **Released**; owner to confirm every episode was made while the plan was paid (the records say so) |
| Bible Cinema music (Eleven Music) | ElevenLabs music API, paid plans | Cinema episodes, trailers | Eleven Music has its own model terms, with use and attribution rules per plan | **Released, owner to confirm** the plan's Eleven Music terms (not yet read for the plan in use) |
| Scripture Audio read by George: Daniel 3, Hosea 1–14, Job 1–17 | ElevenLabs, paid | Reader | as for Cinema voices | **Released** |
| Scripture Audio read by Adrian with Fish Drama 3: Genesis 1–50, Exodus 1–20, 24, 32–34, 40, Hebrews 1–13, Ruth 1–4, Song of Solomon 1–8, Esther 1–10, Proverbs 1–9, 30, 31 | Fish Audio paid API credit, official voice | Reader | paid service; Fish's commercial grant applies to paid services | **Released** |
| Scripture Audio on Fish's **free model**: 1 Samuel 1–31, 2 Samuel 1–24, Daniel 1–2 and 4–12, Exodus 21–23, 25–31, 35–39, Proverbs 10–29 (101 chapters) | Fish Audio `s2.1-pro-free`; 1–2 Samuel also use a **community** voice | Reader | free-plan output is described as personal, non-commercial use; the official clause was not visible; community voice licence unknown | **Held back** (`src/content/media-holds.ts`): the Reader shows the chapter without that recording and the server answers 404. Files kept in Storage |
| Teachings read by "calm storyteller male": Do Not Be Afraid, Sure of What We Cannot See, The LORD Is My Shepherd, While He Was Still Far Off | Fish free model | Teachings | as above | **Held back** (same list) |
| Teachings "Jesus Wept" and "The Kingdom That Will Never Fall" | Google Gemini TTS; part of one made on the free tier | Teachings | Google does not claim ownership of generated output; free-tier inputs may be used to improve Google's products (our input was the published teaching text) | **Released**; owner to confirm |
| Robera's teachings (5) | ElevenLabs clone of the owner's own voice | Teachings | the owner's own voice, with consent; ElevenLabs plan terms | **Released**; owner to confirm the plan was paid when they were made |
| Covers, portraits, scene, plan and teaching pictures | xAI image API | everywhere | xAI's API (enterprise) terms give the customer ownership of output; they restrict presenting output as human-made | **Released**; owner to decide whether pictures are labelled "AI-generated" |
| Huddle sounds | ElevenLabs sound effects, paid | Huddle | as for Cinema | **Released** |
| 5 ElevenLabs assets made on a **free** account (28 Nov 2026, 15:37 UTC): Daniel trailer lines 1.4, 1.6, 1.8 and the sounds `dan-doors`, `dan-march` | ElevenLabs free (the music API refused, which confirms the plan) | the Daniel trailer, and the two sounds also in the published Cinema episodes 1 Samuel 3, 5, 29, 2 Samuel 5, Genesis 14 and Esther 5 (found by matching each render's report against the asset cache) | free-plan output is non-commercial and needs attribution | **Held back** (`HELD_EPISODES` in `src/content/media-holds.ts`): those 6 chapters show no Cinema episode and the server answers "not available". Files kept in Storage. Fix: remake the 2 sounds on the paid plan (about 100 credits) and remix the 6 episodes (free) |
| The Big Picture trailers (62) | ElevenLabs, paid apart from the Daniel assets above | The Big Picture (off in this release) | not part of this release | **Held back**: every trailer id (`<BOOK>-0`) is refused by the server while the feature is off |
| Bible Cinema made between 30 Nov 17:17 and 1 Dec 06:18 UTC (Ruth 1, the first lines of Ruth 2) | ElevenLabs, a 10,000-credit allowance the ledger records as "after the owner paid the invoice" | Cinema | a 10,000 allowance is also the free plan's size | **Released**; owner to confirm that allowance was a paid plan (if not, hold Ruth 1 and 2 the same way) |
| Live voice clips and pictures made **by users** | ElevenLabs, Fish and xAI through the app's keys | public addresses | covered by the Terms of Use; there is no in-app report button yet (the server endpoint exists) | **Released** with removal by contact; owner to decide on a report button |

## The owner-only self-hosted install (owner's decision, 4 December 2026)

The owner asked to listen privately, on their own owner-only install (Cloudflare Access with an owner-only policy, and
the server's own Access check), to the held recordings whose licences permit personal, non-commercial use. That install
runs with the media profile `private-personal` (`src/content/media-holds.ts`, `server/media-profile.ts`); the server
honours it only while Access is configured. bibleever.com runs with the default profile, `public`, and **every hold
above still applies there**.

| Held item | On the owner-only install | Why |
|---|---|---|
| Fish free model, official voice Adrian: Exodus 21–23, 25–31, 35–39 and Proverbs 10–29 (35 chapters) | **Plays** | free-plan output is described as personal, non-commercial use; the voice is one of Fish's own |
| Bible Cinema 1 Samuel 3, 5, 29, 2 Samuel 5, Genesis 14, Esther 5 | **Plays, with attribution** | their only restricted part is the two free-plan ElevenLabs sounds (non-commercial, attribution required); the player shows the credit |
| Fish free model, community voice "Bible Story Teller": 1 Samuel 1–31, 2 Samuel 1–24, Daniel 1–2, 4–12 (66 chapters) | Held | the community voice's licence is unknown |
| The four teachings read by the community voice "calm storyteller male" | Held | as above |
| The Big Picture trailers | Held | the feature is off; Daniel's has free-plan lines |

Nothing on that install is public: no public media addresses, no sharing outside the owner's Access policy, and no
download button for recordings. The files themselves are unchanged and stay in Storage on both deployments.

## How to release a held item
Confirm its rights (for the Fish free model: Fish's current terms for public use, and the community voice's licence), or remake it on a paid plan, record the date and the terms version in this file, then remove its ids from `src/content/media-holds.ts`. Re-recording a held chapter with Drama 3 on paid API credit is the alternative; it costs money, so it needs the owner's approval.

## Sources checked (3 December 2026)
- ElevenLabs help: "Can I publish the content I generate on the platform?" and "What happens to my content after my subscription ends?" (elevenlabs.io/docs/help-center).
- Eleven Music model-specific terms (elevenlabs.io/eleven-music-model-specific-terms).
- Fish Audio Terms of Use (fish.audio/terms), with third-party summaries of the free plan.
- Google Gemini API Additional Terms of Service (ai.google.dev/gemini-api/terms).
- xAI Terms of Service, Enterprise (x.ai/legal/terms-of-service-enterprise).

When a row is confirmed, record the date and the terms version here.
