# Bible Ever, self-hosted on Arcellite

A second, independent install of Bible Ever on the owner's own server, at **https://home.bibleever.com**, behind its own
Cloudflare Tunnel and an owner-only Cloudflare Access application. The public release (`bibleever.com`, Render and
managed Supabase) is separate and unaffected: nothing here talks to the managed Supabase project.

## What runs

One Compose project, `bibleever`, on its own network `bibleever_net`. **No port is published on the host**; the only way in
is the tunnel, and Cloudflare Access checks every request first (the app checks the Access token again).

| Container | Image (all linux/arm64) | Limit | Role |
| --- | --- | --- | --- |
| `bibleever-db` | `supabase/postgres:17.6.1.136` | 1.5 GB, 2 CPUs | PostgreSQL 17 with Supabase's extensions |
| `bibleever-db-config-init` | same | runs once | copies the image's `/etc/postgresql-custom` onto the SSD before the first start |
| `bibleever-auth` | `supabase/gotrue:v2.199.0` | 192 MB | accounts, sign-in, guests, email through Resend |
| `bibleever-rest` | `postgrest/postgrest:v14.18` | 256 MB | the database API, with row-level security |
| `bibleever-realtime` | `supabase/realtime:v2.177.1` | 640 MB | live updates (Study together, Huddle) |
| `bibleever-storage` | `supabase/storage-api:v1.98.7` | 384 MB | media files, on the SSD |
| `bibleever-api-gw` | `envoyproxy/envoy:v1.39.6` | 192 MB | `/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1` |
| `bibleever-app` | `node:24.22.3-bookworm-slim` | 512 MB | the Bible Ever server, read-only, from `releases/current` |
| `bibleever-tunnel` | `cloudflare/cloudflared:2026.11.2` | 128 MB | the tunnel `bibleever-home` |

The tunnel sends `^/(auth|rest|realtime|storage)/v1/` to the gateway and everything else to the app, so the browser
reaches Supabase at the site's own address and the Access cookie covers the API, the WebSocket and the media too.
Upstream: `supabase/supabase` `docker/` at `d65dacd` (30 Nov 2026), see `supabase/UPSTREAM.md`. Studio, Edge
Functions, Supavisor, imgproxy and analytics are not run.

## Where things are

| What | Where |
| --- | --- |
| Compose file, scripts, `.env` (secrets, mode 600) | `/opt/docker/bibleever/` |
| Database files | `/mnt/backup/bibleever/db/data` (USB SSD) |
| Database config copied from the image | `/mnt/backup/bibleever/db/config` |
| Media (Storage) | `/mnt/backup/bibleever/storage` |
| App releases (`current` → the live one) | `/mnt/backup/bibleever/releases/` |
| Backups on the server | `/mnt/backup/bibleever/backups/` (log: `backups/backup.log`) |
| Backups off the server | the owner's PC, `E:\bibleever-selfhost\backups\` |

Only the images live on the microSD card (Docker's root); every byte of data is on the SSD. The SSD's mounts use
`create_host_path: false`: if the SSD isn't mounted (`nofail` in fstab), the containers refuse to start instead of
creating an empty database on the microSD card.

## Everyday commands (on Arcellite, in `/opt/docker/bibleever`)

```sh
docker compose -p bibleever ps                 # state and health
docker compose -p bibleever logs -f --tail 50 app
docker compose -p bibleever stop               # stop Bible Ever only
docker compose -p bibleever up -d              # start (or apply a changed compose file)
docker compose -p bibleever restart app
```

Never `docker compose down -v`, `docker system prune` or `docker image prune` here: other services share the host.

## Updating the app

1. Push to a `selfhost/**` branch; GitHub Actions (`selfhost-bundle.yml`, an ARM64 runner) tests and builds
   `bibleever-<sha>-arm64.tar.gz` with `SHA256SUMS`.
2. Download it (`gh run download <run> -n bibleever-arm64-<sha>`), check `SHA256SUMS`, copy it to
   `/mnt/backup/bibleever/incoming/`.
3. `sh backup.sh`, then `sh release.sh /mnt/backup/bibleever/incoming/bibleever-<sha>-arm64.tar.gz` (fills in this
   install's address and public key, switches `releases/current`).
4. `sh migrate.sh --dry`, then `sh migrate.sh` if it lists new migrations.
5. `docker compose -p bibleever restart app`.

**Rollback:** `ln -sfn /mnt/backup/bibleever/releases/<older sha> /mnt/backup/bibleever/releases/current.new && mv -T
/mnt/backup/bibleever/releases/current.new /mnt/backup/bibleever/releases/current && docker compose -p bibleever restart
app`. A migration is undone with its `supabase/rollback/*.down.sql`, or by restoring the backup taken in step 3.

## Updating the images

The images are pinned. WUD reports new versions to Home Assistant; it doesn't install them. To update one: read its
release notes (and the Supabase `docker/` changes), take a backup, change the tag in `docker-compose.yml`, check free
space on the microSD card (`df -h /`: keep at least 4 GB free; `pull-guarded.sh` stops below that), `docker compose -p
bibleever pull <service>` and `up -d <service>`. Keep the old image until the new one has run for a few days, then remove
that one image by name.

## Media

The install's own Storage holds a copy of the release's media (Scripture Audio, Bible Cinema, teachings, People voice
clips; about 2.9 GB), loaded once from the owner's PC on 4 Dec 2026. Plan-lesson narration ships inside the release
(`dist/plan-audio`). To load more: put `media/<path>` and `types.json` (path → content type) in a folder under
`incoming/`, then run `media-load.mjs` as its header shows. It goes through the Storage API (each file gets its database
row and content type) and replaces files that are already there.

**Media profile.** This install runs with `MEDIA_PROFILE=private-personal` (in `docker-compose.yml`, and in the bundle
build in `selfhost-bundle.yml`): for the owner's personal, non-commercial listening it also plays the held recordings
whose licences allow that (the Fish free-model chapters read by Fish's official voice Adrian, and six Cinema episodes
with two free-plan ElevenLabs sounds, which show their credit). The server ignores the setting unless Cloudflare Access
is configured. Recordings read by Fish community voices, and the trailers, stay held: the app answers 404 for them
whatever Storage holds. The reasons are in `docs/legal/MEDIA_RIGHTS_REVIEW.md`. bibleever.com never sets it.

## Backups

- **Nightly, 03:30 server time** (the user crontab): `backup.sh` writes `base.tar.gz` (a physical copy of the database),
  `postgres.dump` (logical, checked with `pg_restore --list`), `roles.sql`, `storage.tar` (with the extended attributes
  Storage keeps each file's content type in), `release.tar.gz` (the live app release, named in `release`), `env` and
  `SHA256SUMS`. It keeps 14 and warns in the log when the SSD or
  the microSD card passes 85 %.
- **Off the server:** `pull-backup.ps1` on the PC copies new backups to `E:\bibleever-selfhost\backups`, checks every
  checksum and keeps 7 (each backup is about 3 GB once the media are loaded). It uses a backup-only key that can run nothing but `backup-serve.sh` (list and get), from the
  PC's address only:

  ```
  restrict,from="<PC address>",command="sh /opt/docker/bibleever/backup-serve.sh" ssh-ed25519 AAAA… bibleever-backup-pull-…
  ```

  The PC runs it daily from Task Scheduler (see the private notes). The backups hold the install's secrets, so the
  folder is readable by the owner's Windows account only.
- **Prove a backup restores:** `sh restore-test.sh /mnt/backup/bibleever/backups/<time>` restores it into a throwaway
  database with no network, compares exact row counts in every `public`, `auth` and `storage` table with the live one,
  and compares every Storage file and its content type, then removes what it made. To test the PC's copy, copy that
  folder back to the server first.

## Restoring for real (the server or its SSD is lost)

1. Fresh Ubuntu + Docker; mount the new SSD at `/mnt/backup`; create `/mnt/backup/bibleever` owned by the Docker user.
2. Copy this folder to `/opt/docker/bibleever` and put the backup's `env` there as `.env` (mode 600): same keys, so
   sessions and the tunnel keep working.
3. Pull the images (`sh pull-guarded.sh`). Unpack the backup's `release.tar.gz` into `/mnt/backup/bibleever/releases/`
   and point `releases/current` at it (it is already filled in for this install), or install a new bundle with `release.sh`.
4. Database: unpack `base.tar.gz` into `/mnt/backup/bibleever/db/data` as the container's `postgres` user
   (`restore-test.sh` shows the exact commands), mode 700. Media: `tar --xattrs --xattrs-include='user.*' -xf storage.tar
   -C /mnt/backup/bibleever`.
5. `docker compose -p bibleever up -d`, then check `docker compose -p bibleever ps` and https://home.bibleever.com.

## Power loss and reboots

Every service has `restart: unless-stopped` and Docker starts at boot, so the stack comes back by itself (a full
restart measured 28 s to healthy). If the SSD didn't mount, the containers stay down (see above): fix the mount, then
`docker compose -p bibleever up -d`.

## Monitoring

- **Beszel** sees the host and every container through its socket proxy (CPU, memory, disk, temperature).
- **Uptime Kuma** (add by hand in its UI): a *Docker container* monitor for `bibleever-app`, `bibleever-db` and
  `bibleever-tunnel`; and an *HTTP* monitor for `https://home.bibleever.com/` that accepts status 302 (the Access
  sign-in), which proves the tunnel and Cloudflare are answering.
- **Disk:** `backup.log` gets a `WARNING disk` line above 85 %.

## Access and secrets

- `.env` holds the fresh local secrets (database password, JWT secret and the keys made from it, Realtime keys), the
  tunnel token, the Access application's AUD and, once set by the owner, `SMTP_PASS` (a Resend API key). It is never
  printed, committed or copied anywhere but the backups.
- Cloudflare: tunnel `bibleever-home` (remotely managed), DNS `home` → the tunnel, Access application "Bible Ever home
  (Arcellite)" with the reusable "Bible Ever owner only" policy. Deleting the Access application would leave the API
  paths open to the internet: delete the DNS record or stop `bibleever-tunnel` first.
- Paid providers (DeepSeek, ElevenLabs, Fish, xAI) are off: their keys and budgets are not set.
