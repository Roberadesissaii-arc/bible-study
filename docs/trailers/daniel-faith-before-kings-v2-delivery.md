# Faith Before Kings — Daniel trailer, version 2: delivery

**Status: made, checked, NOT published.** Version 1 “Daniel in Babylon” is still the live trailer and is unchanged. Version 2 is an independent production version (`DAN-0` v2, render in `.data/cinema/DAN-0/v2/`), waiting for your listening approval.

- **Final MP3:** `.data/cinema/DAN-0/v2/DAN-0.mp3` — 2:25, 48 kHz stereo, 256 kbps.
- **Update after your first listen:** the ending now also says “Listen now… in Scripture Audio and Bible Cinema.” before the tagline (the same recording as the earlier trailers, no cost), and the closing signature ends with its own ring (it had faded into 6 s of digital silence). Re-rendered: −16.4 LUFS, peaks −1.8 dBTP, all 8 checks pass. The transcript check on the version with this line: 230 words, 0 differences (100%), 41 credits; the final render only shortens the signature, the speech is the same. The actual timeline below is from the first render (2:22); the closing now runs: …endures forever. · Listen now… in Scripture Audio and Bible Cinema. · Experience the story. Discover the Word. · signature.
- **Final production script:** `src/content/cinema/daniel-trailer.ts` (version 2); the approved creative document is `docs/trailers/daniel-faith-before-kings-v2.md`. Every line, sound and music cue below is the final script as rendered.
- **All checks passed:** loudness −16.3 LUFS, true peak −1.8 dBTP, no clipping, no speech overlap, no unscripted silence; transcript 222 words, 0 differences (100%), no directions spoken. Measured, not listened to.

## What changed in the final pass (your production approval)

- **One signature for the whole collection** (`sig-bc`, 16 s, one recording): its first 6 s open the trailer under “The Book of Daniel.”, and its last 10 s close it under “Experience the story. Discover the Word.” — so the opening and closing share one melody by construction. Both duck under the narration.
- **The tagline** “Experience the story. Discover the Word.” is now recorded once in the trailer voice; every future trailer reuses that exact recording (same text, direction and voice = same cached file).
- **The dream as two moments:** “Tell me the dream.” → a pause → Arioch bringing Daniel in (footsteps, 2:25) → “There is a God in heaven who reveals secrets.”
- **The decree line:** “Even when a king’s decree forbade him to pray to his God… he would not turn away.”
- **The climax:** “He saw kingdoms rise. Empires fall. The dead awakened. And a kingdom that would never pass away.” (original narration reflecting 2:44, 7:14 and 12:2).
- All eight sequences kept, including the humbling of Nebuchadnezzar; the furnace and the den left unresolved.

## Actual credit consumption

| When | Account | What | Credits |
|---|---|---|---|
| 15:37 UTC | **free plan** (before the plan was fixed) | 3 trailer-voice lines (1.4, 1.6, 1.8), marching, palace doors | 271 |
| 15:37 UTC | free plan | the signature — refused (“Music API is not available for free users”), not charged | 0 |
| 15:41 UTC | Starter (paid), after the fix | 28 assets: the signature (16 s), the Daniel motif (90 s), 16 voice lines, 4 effects, 6 backgrounds | 2,784 (measured on the account: 0 → 2,784) |
| after | Starter | transcript check | 40 |
| after the ending update | Starter | transcript check | 41 |
| **Total** | | | **3,136 of the 4,000 approved** |

The music’s real cost was taken from the account (2,784 − 1,459 for voices and sounds = 1,325 for the two music pieces); the ledger had booked them at their 1,590 list estimate and was corrected to the measured figure, which is what let the transcript check fit under the cap. Reused at no cost: 8 voice lines, the horns, the furnace flare, the hand on the wall, the riser, the countryside, three Job music cues; made locally for free: wind, footsteps (twice), footsteps away, fabric (twice), a quiet room, a shutter.

## Known limitations

1. **Five assets were made on the free plan** (the three opening trailer lines, the marching, the palace doors). ElevenLabs’ free plan has different terms for the audio it makes (for example attribution and limits on commercial use). To keep the whole trailer under your paid plan’s terms, those five can be remade on the paid account for about 270 credits (still within the 4,000) — this needs a small script change only (their text would get a new cache key), and a re-render.
2. **The original computer’s Daniel recordings were not recovered** — that computer can’t be reached from here — so the Daniel backgrounds and effects were generated new (same prompts as the original production).
3. **Where the motif sits in the score is the music model’s choice.** The prompt asks for the climax at 65–90 s and the trailer uses it from 62 s; I can measure, not listen, so if the climax lands early or late, the cue point is adjusted by remixing (free).
4. **The signature’s split at 6 s** is likewise requested from the model, not guaranteed; the opening part and the closing part can be moved by remixing (free).
5. **Three of Job’s music cues** still colour the middle sequences (dream, furnace, wall, den); Daniel’s own motif opens and closes the trailer.
6. **Runtime 2:22** — inside the approved 2:10–2:25.
7. **Earlier-made character lines** (“There is a God in heaven…”, “Who is that god…”, “Our God whom we serve…”, “MENE, MENE…”, “Your God whom you serve…”, “I saw in the night visions…”) are the same recordings as in version 1.

## Actual audio timeline (from the render, 2:22.2)

Every time below is where the clip actually sits in the finished MP3, built from the measured length of each recording. Layers: narration, dialogue, effects, backgrounds and music are separate stems (`.data/cinema/DAN-0/v2/bus-*.wav`).

### 0:00.0–0:14.8 · The exile

- Background 0:00.0–0:14.8 · `loc-dt-wind` — Distant wind over open land. (made locally)
- Music 0:00.5–0:06.7 · `sig-bc` — generated (in the cache)
- Music 0:05.1–0:14.8 · `mus-dan-motif` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 0:02.7–0:04.7 | narration | Trailer voice | [deep, slow] The book of Daniel. | Original trailer narration |
| 0:05.1–0:10.1 | sfx | `dan-march` | Soldiers bring the young men of Judah to Babylon (1:1–4). | Sound design |
| 0:06.3–0:08.5 | narration | Trailer voice | [intimate, deliberate] They could take him from his homeland. | Original trailer narration |
| 0:08.3–0:09.7 | sfx | `loc-dt-cloth` | Fabric moving as the young men are brought into the king’s court (1:3–5). | Sound design |
| 0:08.9–0:11.0 | narration | Trailer voice | [intimate] They could give him a different name. | Original trailer narration |
| 0:11.4–0:14.4 | sfx | `dan-doors` | The palace doors of Babylon open (staging). | Sound design |
| 0:12.3–0:14.8 | narration | Trailer voice | [quiet, resolute] But they could not change whom he worshiped. | Original trailer narration |

### 0:15.7–0:33.6 · The king’s dream

- Background 0:15.7–0:33.6 · `dan-night-palace` — generated (in the cache)
- Music 0:16.2–0:33.6 · `mus-job-court` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 0:16.2–0:18.4 | sfx | `loc-dt-steps` | Footsteps in the palace at night (staging). | Sound design |
| 0:18.4–0:19.7 | dialogue | Nebuchadnezzar | [troubled, demanding] Tell me the dream. — **Daniel 2:9** | Scripture, exact excerpt |
| 0:21.3–0:23.5 | sfx | `loc-dt-steps` | Arioch brings Daniel in before the king in haste (2:25). | Sound design |
| 0:23.8–0:27.0 | dialogue | Daniel (young) | [steady] There is a God in heaven who reveals secrets. — **Daniel 2:28** | Scripture, exact excerpt |
| 0:27.6–0:30.7 | narration | Trailer voice | [low] A mystery no earthly wisdom could unlock. | Original trailer narration |
| 0:31.1–0:33.6 | sfx | `trailer-riser` | A deep musical pulse into the next sequence (sound design). | Sound design |

### 0:33.1–0:56.7 · The test of faith

- Background 0:33.1–0:42.7 · `dan-plain` — generated (in the cache)
- Music 0:39.2–0:49.8 · `mus-job-calamity` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 0:33.6–0:36.6 | sfx | `dan-horns` | The music that called all peoples to bow to the golden image (3:5). | Sound design |
| 0:35.6–0:37.0 | dialogue | The herald | [commanding, loud] Fall down and worship! — **Daniel 3:5** | Scripture, exact excerpt |
| 0:37.1–0:40.6 | sfx | `dan-crowd-bow` | Thousands fall down before the golden image (3:7). | Sound design |
| 0:39.2–0:42.7 | dialogue | Nebuchadnezzar | [furious] Who is that god who will deliver you out of my hands? — **Daniel 3:15** | Scripture, exact excerpt |
| 0:43.2–0:46.5 | dialogue | Meshach | [steady, strong] Our God whom we serve is able to deliver us. — **Daniel 3:17** | Scripture, exact excerpt |
| 0:46.9–0:49.8 | dialogue | Abednego | [firm] But if not… we will not serve your gods. — **Daniel 3:18** | Scripture, shortened quotation |
| 0:50.4–0:55.9 | environment | `dan-furnace` | The burning fiery furnace (3:19–23); the music drops out for it. | Sound design |
| 0:51.2–0:54.2 | sfx | `dan-whoosh-fire` | The furnace flares as the three are thrown in (3:21–22). | Sound design |
| 0:53.0–0:56.7 | dialogue | Nebuchadnezzar | [astonished, rising] Didn’t we cast three men bound into the middle of the fire? — **Daniel 3:24** | Scripture, exact excerpt |

### 0:57.2–1:06.7 · A king humbled

- Background 0:57.2–1:02.0 · `dan-night-palace` — generated (in the cache)
- Music 0:57.7–1:06.7 · `mus-job-court` — generated (in the cache)
- Background 0:59.5–1:06.7 · `job-field` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 0:57.7–0:59.9 | narration | Trailer voice | [low, ominous] He would witness the pride of kings… | Original trailer narration |
| 0:59.5–1:02.0 | sfx | `dan-crown` | A crown set down: the kingdom taken from him (4:31). | Sound design |
| 1:00.0–1:03.3 | narration | Trailer voice | [low] …and learn how quickly their glory could disappear. | Original trailer narration |
| 1:03.9–1:06.7 | dialogue | Nebuchadnezzar | [humbled, quiet] His kingdom is an everlasting kingdom. — **Daniel 4:3** | Scripture, exact excerpt |

### 1:07.2–1:19.8 · The writing on the wall

- Background 1:07.2–1:15.9 · `dan-feast` — generated (in the cache)
- Music 1:12.1–1:19.8 · `mus-job-court` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 1:07.7–1:10.7 | sfx | `dan-wine` | Wine poured at Belshazzar’s feast (5:1–4). | Sound design |
| 1:08.5–1:11.9 | narration | Trailer voice | [low] Then came a night when an empire’s future was weighed. | Original trailer narration |
| 1:12.1–1:15.9 | sfx | `dan-hand-writes` | A hand writes on the plaster; a cup falls; the hall goes silent (5:5–6). | Sound design |
| 1:16.1–1:19.8 | dialogue | Daniel (old) | [grave, slow] MENE, MENE, TEKEL, UPHARSIN. — **Daniel 5:25** | Scripture, exact excerpt |

### 1:20.9–1:39.7 · The lions’ den

- Background 1:20.9–1:28.7 · `loc-dt-room` — A quiet stone room. (made locally)
- Music 1:21.4–1:29.0 · `mus-job-worship` — generated (in the cache)
- Background 1:26.8–1:39.7 · `dan-den` — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 1:21.4–1:23.4 | sfx | `loc-dt-shutter` | Daniel’s windows open toward Jerusalem (6:10). | Sound design |
| 1:22.8–1:24.2 | sfx | `loc-dt-cloth` | He kneels to pray, as he always had (6:10). | Sound design |
| 1:22.8–1:26.6 | narration | Trailer voice | [quiet] Even when a king’s decree forbade him to pray to his God… | Original trailer narration |
| 1:26.3–1:28.7 | sfx | `loc-dt-steps` | His accusers come (6:11). | Sound design |
| 1:27.3–1:29.0 | narration | Trailer voice | [firm] …he would not turn away. | Original trailer narration |
| 1:29.5–1:33.6 | dialogue | Darius the Mede | [anguished, low] Your God whom you serve continually, he will deliver you. — **Daniel 6:16** | Scripture, exact excerpt |
| 1:33.9–1:37.1 | sfx | `dan-stone-seal` | A stone was laid on the mouth of the den and sealed (6:17). | Sound design |
| 1:35.9–1:39.4 | sfx | `loc-dt-away` | The king goes back to his palace (6:18). | Sound design |

### 1:39.2–2:02.2 · Beyond earthly kingdoms

- Background 1:39.2–2:00.7 · `dan-sea-storm` — generated (in the cache)
- Music 1:39.7–2:02.2 · `mus-dan-motif` (from 62 s into the recording) — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 1:39.7–1:43.2 | narration | Trailer voice | [rising] But Daniel’s story reaches far beyond Babylon. | Original trailer narration |
| 1:44.0–1:52.1 | narration | Trailer voice | [building] He saw kingdoms rise. Empires fall. The dead awakened. And a kingdom that would never pass away. | Original trailer narration |
| 1:52.7–2:00.7 | dialogue | Daniel (old) | [reverent] I saw in the night visions, and behold, there came with the clouds of the sky one like a son of man. — **Daniel 7:13** | Scripture, exact excerpt |

### 2:01.9–2:22.2 · Faith Before Kings

- Music 2:12.2–2:22.2 · `sig-bc` (from 6 s into the recording) — generated (in the cache)

| Time | Layer | Who / sound | Line | Class |
|---|---|---|---|---|
| 2:01.9–2:03.9 | narration | Trailer voice | [deep, slow] The book of Daniel. | Original trailer narration |
| 2:04.4–2:06.0 | narration | Trailer voice | [dignified] Faith Before Kings. | Original trailer narration |
| 2:06.9–2:12.0 | narration | Trailer voice | [full, certain] Earthly kingdoms pass away. God’s kingdom endures forever. | Original trailer narration |
| 2:12.8–2:16.2 | narration | Trailer voice | [warm, resolute] Experience the story. Discover the Word. | Original trailer narration |

## Technical audio measurements

| Check | Result | Pass |
|---|---|---|
| integrated loudness −16 ±1 LUFS | -16.3 | yes |
| true peak of the encoded MP3 ≤ −1.5 dBTP | -1.8 | yes |
| no clipped samples (decoded MP3) | 0 | yes |
| 48 kHz stereo MP3 ≈ 256 kbps | 48000 Hz, 2 ch, 256 kbps | yes |
| duration matches the timeline (±50 ms) | 142.219 vs 142.219 | yes |
| mono compatible (phase > 0, fold-down drop < 3 dB) | phase 0.61, drop 0.1 dB | yes |
| no unscripted digital silence ≥ 4 s | 0 | yes |
| no speech overlap / order / missing clips | 0 | yes |

Stem levels (integrated LUFS before the master): dialogue -16.8 · narrator -15.7 · environment -25.2 · sfx -24.2 · music -20.8

## Transcript verification (speech-to-text of the finished MP3)

222 words, 0 differences (100% match); delivery directions heard aloud: none.

> The Book of Daniel. They could take him from his homeland. They could give him a different name, but they could not change whom he worshiped. Tell me the dream. There is a God in heaven who reveals secrets. A mystery no earthly wisdom could unlock. Fall down and worship. Who is that God who will deliver you out of my hands? Our God, whom we serve, is able to deliver us. But if not, we will not serve your gods. Didn't we cast three men bound into the middle of the fire? He would witness the pride of kings and learn how quickly their glory could disappear. His kingdom is an everlasting kingdom. Then came a night when an empire's future was weighed. Mene, mene, tekel, upharsin. Even when a king's decree forbade him to pray to his God, he would not turn away. Your God, whom you serve continually, he will deliver you. But Daniel's story reaches far beyond Babylon. He saw kingdoms rise, empires fall, the dead awakened, and a kingdom that would never pass away. I saw in the night visions, and behold, there came with the clouds of the sky one like a son of man. The Book of Daniel. Faith before kings. Earthly kingdoms pass away. God's kingdom endures forever. Experience the story. Discover the word.
