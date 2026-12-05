# Media storage: moving from Supabase Storage to Cloudflare R2

Status (5 Dec 2026): **prepared and tested in isolation, not switched.** Production media is still in the Supabase `media`
bucket. Nothing in this document has been done to production, and no Cloudflare service has been bought.

## Why

The Supabase organization is over the free Storage quota (about 3.1 GB in 1,681 objects). When the grace period ends,
Supabase restricts the whole organization's API, so the app's sign-in and data would stop too, not only media. The two
ways out are a paid Supabase plan, or moving media elsewhere and bringing the bucket back under the quota.

## How the app reads and writes media

Every read and write goes through six operations (`get`, `put`, `signedUrl`, `remove`, `has`, `list`) on the server's
runtime (`server/runtime.ts`). Two stores implement them:

| Store | Where | Chosen by |
| --- | --- | --- |
| Supabase Storage, private bucket `media` | `supabaseMedia()` in `server/supabase-runtime.ts` | default |
| Any S3-compatible bucket (Cloudflare R2) | `server/s3-store.ts` (AWS SigV4 with `node:crypto`, no SDK) | `MEDIA_STORE=s3` + `S3_*` |

The same setting is read by the production server, the dev server and every upload script (`drama-make`, `cinema`,
`teaching-make`, `teaching-import`, `teaching-outro`, `voices-pregen`) and by `media-takedown`, so they can never write
to different stores. An incomplete `MEDIA_STORE=s3` stops the server at start instead of falling back.

Nothing else changes:
- **Streaming:** the server still streams through short-lived (60 min) signed addresses (`server/stream.ts`); with R2
  they are SigV4 presigned GETs. The bucket stays private, and the address never reaches the browser.
- **Rights holds and the teaching schedule** (`src/content/media-holds.ts`, `teaching-schedule.ts`) are decided by the
  server before it touches storage, so they hold whatever the store.
- **Takedowns:** `scripts/media-takedown.mts` removes from whichever store is configured.

## Migration: `scripts/media-migrate.mts`

- **Copies from the local copies first** (the `E:` media seed and `E:\bible-study-media-backup\<day>`), which avoids
  Supabase egress, and downloads from Supabase only what the copies lack or hold differently.
- **Supabase's own list decides what exists** (`--from supabase`), so a file taken down since a local copy was made is
  never brought back. A local copy is used only when its size, and its MD5 where Supabase's ETag is one, match.
- **Every copy is checked** afterwards: the same size, and the bucket's ETag equals its MD5. Then the whole bucket is
  compared with what should be there. `--manifest <file>` writes the record.
- **Repeatable:** a second run copies only what is missing or different, so it can be run again just before switching.
- `--prune` removes from the bucket (never from Supabase) files Supabase no longer has.
- **Without `--yes` it only prints the plan.** It never deletes anything from Supabase.

## Tested (5 Dec 2026, isolated)

All against a local S3-compatible server (Versity Gateway in Docker; MinIO no longer publishes images) and the local
Supabase stack. No production data was written or read for these tests.
- `tests/s3-store.test.ts` (12): the signatures match AWS's own published SigV4 examples (header and presigned); key
  encoding; settings refuse incomplete or plain-http endpoints; get/has/list/listAll/remove/signed address behaviour.
- Store against the live test server (16 checks): bytes round-trip, ETag = MD5, folder listing, names with spaces and
  brackets, presigned Range → 206 with the right bytes, past the end → 416; a tampered, expired, wrong-secret or
  unsigned request is refused.
- Migration with a Supabase stand-in holding a file changed since the local copy, a file only in Supabase and a
  taken-down file that is still in the local copy: the changed one was taken from Supabase, the taken-down one was not
  copied, every copy verified, a second run copied nothing, `--prune` and `--reverse` worked.
- The built production server with `MEDIA_STORE=s3` (19 checks): Scripture Audio, Cinema, teachings and voice clips
  served from the bucket, seeking (206) and whole files byte for byte, 404 and 416, the rights holds (a held teaching,
  Scripture Audio chapter and Cinema episode stay unavailable though stored), a scheduled teaching held before it opens,
  a takedown with `media-takedown.mts`, no bucket address in any response, and refusal to start when a key is missing.

**Not tested:** a real R2 bucket (needs the account below), and the full 1,681-object copy.

## Cost (Cloudflare's published R2 prices)

Storage $0.015 per GB-month; Class A (writes, lists) $4.50 per million; Class B (reads, HEAD) $0.36 per million; no
egress charge. Free each month: 10 GB-month, 1 million Class A, 10 million Class B.
- **Storage:** about 3.1 GB, so free (until about 10 GB).
- **The one-time copy:** about 1,700 writes and a few lists: free.
- **Running:** each play is one or more ranged reads (Class B); the voice cache lists its folder every few minutes
  (Class A, a few thousand a month); publishing writes a handful of files. Even 1 million plays a month with five
  reads each stays under the free 10 million reads.
- **Expected bill: $0 a month** at today's size and traffic.

**Account requirement:** R2 needs an "R2 subscription" added through checkout, which asks for a payment method even for
the free allowance, and R2 has no hard spending cap (usage past the free tier is billed). That is the owner's decision.

## Switching over (owner's approval needed for each step)

1. Owner: create the R2 subscription and a private bucket, and an Object Read & Write API token for that bucket only.
2. Put the `S3_*` settings in `.env.local` **without** `MEDIA_STORE`, and run the migration plan, then with `--yes`:
   `npx tsx --tsconfig tsconfig.app.json scripts/media-migrate.mts --from supabase --from dir:<seed> --from dir:<newer copy> --manifest <private folder>\r2-manifest.json`
   (the script reads the bucket settings directly; `MEDIA_STORE` only decides what the app uses).
3. Pause publishing; run step 2 again (copies only what changed).
4. Add `MEDIA_STORE=s3` and the `S3_*` keys to Render and to `.env.local`; deploy by hand.
5. Smoke test: Reader audio and seeking, Cinema, a teaching, a voice clip, a new upload, `/api/ready`.
6. Only after the owner is satisfied, and with a fresh copy of the bucket kept off Supabase: remove media from the
   Supabase bucket to get under the quota (owner's approval; this is the only deletion).

## Rollback

- Remove `MEDIA_STORE` from Render and redeploy: the app reads the Supabase bucket again, which still holds everything
  until step 6.
- Anything made while R2 was live (new recordings, voice clips) goes back with
  `scripts/media-migrate.mts --reverse` (plan first, then `--yes`): it copies to Supabase what the bucket has and
  Supabase lacks or holds differently.
