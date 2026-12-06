# Bible Ever, self-hosted

Bible Ever and its whole backend run on one Linux server you own: the app, PostgreSQL, accounts (Auth), live updates
(Realtime) and media (Storage). The same files work on a Raspberry Pi 5 (linux/arm64) and on an ordinary amd64 server.
Everything that differs between servers is in one `.env` file, and one command, `./bibleever`, does every job: install,
check, upgrade, roll back, migrate, back up, restore, move servers, import from Supabase and monitor.

The public release still runs on Render and managed Supabase (`bibleever.com`). This folder doesn't talk to them, except
for the read-only export and media copy described in `docs/ops/SELF_HOST_MIGRATION.md`, the plan for moving there.

## What runs

One Compose project (default name `bibleever`, from `COMPOSE_PROJECT_NAME`) on its own Docker network. **No database,
Auth, Realtime, Storage or admin port is ever published on the host.** The only way in is the ingress you choose.

```
 visitors ── Cloudflare Tunnel (tunnel) ─┐
          └─ Caddy, HTTPS on 80/443 (https)┴─▶ edge :8080 ─┬─ /auth|rest|realtime|storage/v1 ─▶ api-gw ─▶ auth, rest, realtime, storage ─▶ db
                                                           └─ everything else ─────────────────▶ app ─────────────────────────────────┘
```

| Service | Image (multi-arch, pinned) | Memory limit | Role |
| --- | --- | --- | --- |
| `db` | `supabase/postgres:17.6.1.136` | `DB_MEMORY` 1536m | PostgreSQL 17 with Supabase's extensions |
| `db-config-init` | same | runs once | copies the image's `/etc/postgresql-custom` into `DATA_ROOT` before the first start |
| `auth` | `supabase/gotrue:v2.199.0` | `AUTH_MEMORY` 192m | accounts, sign-in, guests, email |
| `rest` | `postgrest/postgrest:v14.18` | `REST_MEMORY` 256m | the database API, with row-level security |
| `realtime` | `supabase/realtime:v2.177.1` | `REALTIME_MEMORY` 640m | live updates (Study together, Huddle) |
| `storage` | `supabase/storage-api:v1.98.7` | `STORAGE_MEMORY` 384m | media files, on disk under `MEDIA_ROOT` |
| `api-gw` | `envoyproxy/envoy:v1.39.6` | `GATEWAY_MEMORY` 192m | checks the API key and routes the four Supabase APIs |
| `app` | `node:24.22.3-bookworm-slim` | `APP_MEMORY` 512m | the Bible Ever server, read-only, from `releases/current` |
| `edge` | `caddy:2.10-alpine` | `EDGE_MEMORY` 96m | the internal router on :8080 (never published) |
| `tunnel` | `cloudflare/cloudflared:2026.11.2` | `TUNNEL_MEMORY` 128m | only with `INGRESS=tunnel` |
| `https` | `caddy:2.10-alpine` | 128m | only with `INGRESS=https`: the only service that publishes ports (80, 443) |

The browser reaches Supabase at the site's own address (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`), so
there is one hostname, one certificate and no cross-site requests.

**Visitor addresses.** `edge` takes the visitor's address from `CF-Connecting-IP` (Cloudflare) or `X-Forwarded-For`
only when the request comes from a private address (the tunnel or the `https` container), and passes it on as
`X-Forwarded-For` and `X-Client-IP`. The app's limits and Auth's rate limits (`GOTRUE_RATE_LIMIT_HEADER`) count each
visitor separately. The `https` container strips both headers from the internet, so they can't be forged.

Upstream Supabase files: `supabase/UPSTREAM.md`. Studio, Edge Functions, Supavisor, imgproxy and analytics are not run.

## What you need

- Linux on amd64 or arm64 (a Raspberry Pi 5 with 64-bit Raspberry Pi OS or Ubuntu), Docker Engine with Compose v2,
  `openssl`, `curl` and `sha256sum`. The user that runs `./bibleever` must be in the `docker` group.
- A data disk with a Linux filesystem that keeps extended attributes (ext4, xfs or btrfs; **not** exFAT, NTFS or FAT).
  Storage keeps each file's content type in them, and `./bibleever check` tests it.
- An address and a way in: a Cloudflare Tunnel token, or a DNS name pointing at the server with ports 80 and 443 open.
- For a public site: an SMTP account for sign-up confirmations and password resets (for example Resend).

### Resources

See **Measured** below. The figures come from the CI runs (`selfhost-portable.yml`) on GitHub's amd64 and arm64
runners with the Raspberry Pi sized limits in `.env.example`.

| | Minimum | Recommended |
| --- | --- | --- |
| Memory | 4 GB (lower the limits, see below) | **8 GB** (Raspberry Pi 5 8 GB): the default limits add up to about 3.9 GB, leaving room for the OS, backups and other services |
| CPU | 4 cores (Pi 5) | 4 cores or more |
| System disk | 16 GB free for the OS and images (the images take about 3.5 GB) | 32 GB |
| Data disk | about 20 GB with today's media and `BACKUP_KEEP=3`; about **70 GB with the default `BACKUP_KEEP=14`** | **NVMe SSD, 128 GB or more** |

#### Measured (CI run of 6 Dec 2026, commit `496dc37`)

Every service under its default limit, after the whole test lifecycle, then 32 clients at once for 60 s against the
page, `/api/ready`, a REST read and an Auth call (`deploy/selfhost/test/load.mjs`):

| Service (limit) | amd64 idle | amd64 peak | arm64 idle | arm64 peak |
| --- | ---: | ---: | ---: | ---: |
| db (1.5 GiB) | 94 MiB | 133 MiB | 94 MiB | 133 MiB |
| realtime (640 MiB) | 213 MiB | 213 MiB | 210 MiB | 210 MiB |
| storage (384 MiB) | 79 MiB | 79 MiB | 77 MiB | 78 MiB |
| rest (256 MiB) | 24 MiB | 52 MiB | 62 MiB | 112 MiB |
| app (512 MiB) | 36 MiB | 56 MiB | 39 MiB | 56 MiB |
| api-gw (192 MiB) | 22 MiB | 30 MiB | 23 MiB | 30 MiB |
| edge (96 MiB) | 11 MiB | 25 MiB | 12 MiB | 25 MiB |
| auth (192 MiB) | 11 MiB | 14 MiB | 10 MiB | 15 MiB |
| **all** | **about 490 MiB** | **about 600 MiB** | **about 530 MiB** | **about 660 MiB** |

- "Peak" is each service's own highest reading, so the total is a little above any single moment. The tunnel
  container isn't in this run (it used the router directly); it adds about 25 MiB.
- **Load:** 0 errors on either. amd64: 3,678 requests/s, p95 13–22 ms. arm64: 7,492 requests/s, p95 5–15 ms. GitHub's
  arm64 runner (4 Neoverse cores) is much faster than a Raspberry Pi 5 (4 Cortex-A76 at 2.4 GHz), so expect a
  fraction of that throughput on a Pi. That is still far above what the site sees today, but it wasn't measured on a Pi.
- **The load is short requests only.** It doesn't hold WebSockets open (Study together, Huddle), upload media or
  stream audio. Each open live connection costs Realtime memory, and audio streams cost disk and network bandwidth.
- **A long-running install:** the older layout on a Pi 4-class arm64 machine (Cortex-A72, 8 GB) idles at about
  730 MiB after days of use (Realtime 223 MiB, database 121 MiB).
- **Disk:** the images in use take about 3.1 GB (amd64) and 3.6 GB (arm64). A release bundle is about 0.67 GB. Today's
  media is 2.9 GB (1,681 files). The database is small: the data dump is well under 1 MB. **Each backup** holds the
  media, the bundle and the release, so it is about 4.5 GB today. The data disk needs the database, the media, about
  three releases (about 2 GB) and `BACKUP_KEEP` backups, plus `MIN_FREE_GB`.

On a 4 GB machine, lower `DB_MEMORY` to 1024m, `DB_SHARED_BUFFERS` to 128MB, `DB_CACHE_SIZE` to 512MB and
`REALTIME_MEMORY` to 512m, and don't run other heavy services beside it. **These numbers aren't a promise about
concurrent users**: they show what the measured load used. Most requests are pages and media served from disk, and
live features (Study together, Huddle) hold one WebSocket each. Watch `docker stats` once real people use it.

## Install on a new server

**The install package** is the one file to carry to a server: `bibleever-<sha>-<profile>.tar.gz` (with its `.sha256`),
from CI (Actions → Self-host bundle) or built on any machine with Docker and a git checkout:
`deploy/selfhost/bibleever package --profile public --out <folder>`. It holds:

- this folder's tools (`bibleever`, `docker-compose.yml`, the Caddy config, `.env.example`, this README), taken from git;
- `release/bibleever-<sha>-<profile>.tar.gz`, the built app and its database migrations;
- `PACKAGE` (the commit, profile, build time and every image it runs, each pinned by digest and checked to exist for
  both linux/amd64 and linux/arm64) and `SHA256SUMS`.

It holds no `.env`, no keys and no user data: `package` refuses to finish if it finds a `.env`, a private key, a
Supabase secret or service token, or a Supabase Cloud address in the build. Secrets are made on the server by `init`.

**The server needs:** 64-bit Linux (arm64 or amd64), Docker Engine 24 or newer with the Compose plugin, `curl`, `tar`,
`openssl`, `sha256sum` and `sudo`, a data disk (see Resources), and either a Cloudflare Tunnel token or a DNS name with
ports 80 and 443 open. Nothing else is installed on the host.

```sh
# 1. the folder, owned by your user, and the package unpacked into it
sudo mkdir -p /opt/bibleever && sudo chown "$USER" /opt/bibleever
sha256sum -c bibleever-<sha>-public.tar.gz.sha256
tar -xzf bibleever-<sha>-public.tar.gz -C /opt/bibleever --strip-components=1
cd /opt/bibleever && sha256sum -c SHA256SUMS

# 2. the data disk (example: an NVMe SSD at /srv/bibleever, mounted with nofail in /etc/fstab)
sudo mkdir -p /srv/bibleever && sudo chown "$USER" /srv/bibleever

# 3. settings: fresh secrets in .env (mode 600), folders under DATA_ROOT
./bibleever init --public-url https://bible.example.org --data-root /srv/bibleever --ingress tunnel --site-mode public
#    then edit .env: TUNNEL_TOKEN (or ACME_EMAIL for --ingress https), SMTP_*, VAPID_* (optional), ALERT_WEBHOOK_URL
./bibleever check

# 4. install the package's release: pull the pinned images, start, apply every migration, check health
./bibleever install
```

`./bibleever install <bundle.tar.gz>` still installs a bare release bundle (from CI, or `./bibleever bundle` in a git
checkout); without an argument it uses the package's own `release/` bundle.

**Cloudflare Tunnel** (`INGRESS=tunnel`): create a remotely managed tunnel, copy its token into `TUNNEL_TOKEN`, and give
it **one** public hostname whose service is `http://edge:8080`. Nothing listens on the server's network.

**Your own HTTPS** (`INGRESS=https`): point the DNS name at the server, open ports 80 and 443, and set `ACME_EMAIL`.
Caddy gets and renews the certificate. `HTTPS_BIND` limits it to one address if the server has several.

**Private site** (`SITE_MODE=private`): only people a Cloudflare Access application lets in. Set `ACCESS_TEAM_DOMAIN` and
`ACCESS_AUD`; the app checks the Access token on every request too. `MEDIA_PROFILE=private-personal` (and a bundle
built with `--profile private-personal`) is allowed only here: it also plays the held recordings whose licences allow
personal, non-commercial listening (see `docs/legal/MEDIA_RIGHTS_REVIEW.md`). **A public site never uses either:** `check`
refuses Access settings or a media profile with `SITE_MODE=public`, and every media hold applies.

## Everyday commands (in the install folder)

```sh
./bibleever status            # every service and its health
./bibleever health            # services, plus the routes through edge: page, /api/ready, Auth, REST, Storage
./bibleever logs app          # last 200 lines of one service
./bibleever restart [service]
./bibleever down              # stop Bible Ever only (data stays)
./bibleever up                # start; refuses while database migrations are pending
./bibleever check             # settings, disks, Docker, published ports, the installed release
```

Never `docker compose down -v`, `docker system prune` or `docker volume prune`: other services may share the host, and
the data lives in bind mounts under `DATA_ROOT`, which those don't touch, but the images and networks do.

## Upgrading and rolling back

```sh
./bibleever upgrade /path/to/bibleever-<sha>-public.tar.gz     # a new install package
```

With a package it first checks its checksums and that it has the same profile, moves the current tools aside to
`.previous-tooling/<old-sha>-<time>/`, puts the package's tools and release in place (`.env` is never touched), runs
`init` to add any new settings with their defaults, and then upgrades to the package's release as below. A bare release
bundle (`./bibleever upgrade bibleever-<sha>-public.tar.gz`) upgrades the app only and keeps the tools.

It takes a backup, unpacks the bundle as a new release (filled in for this server's address and keys), applies the
release's missing database migrations, switches `releases/current`, recreates the app and checks health. If anything
fails it switches back to the previous release.

```sh
./bibleever rollback            # the previous release
./bibleever rollback <id>       # a named one (ls $DATA_ROOT/releases)
```

Migrations aren't undone by a rollback: each is written to work with the release before it. To undo one, use its
`supabase/rollback/*.down.sql`, or restore the backup the upgrade took.

**Migrations** are the release's `supabase/migrations/*.sql`, recorded by name in `app_private.migrations` (the same
table and rules as the cloud database, `scripts/migration-files.mjs`). `./bibleever migrate --dry` lists what's missing.
A file renamed after it was applied somewhere is listed in `supabase/migration-renames.txt` ("current earlier"): where
the earlier name is recorded the file counts as applied, and history is never rewritten.

**Images** are pinned by tag and digest (`name:tag@sha256:…`, the multi-arch index, so the same line pulls the right
image on arm64 and amd64) in `docker-compose.yml`, and the Node and backup-tool images at the top of `bibleever`. An
upgrade by package brings its own pinned set. To change one by hand: read its release notes (and the Supabase `docker/`
changes), take a backup, change the tag and digest (`docker buildx imagetools inspect <name:tag>` shows the index
digest), `docker compose pull <service>`, `./bibleever up`, `./bibleever health`; then build a new package so the change
is recorded. Keep the old image until the new one has run for a few days.

**A backup restores only into the PostgreSQL major version it was made with**: `restore` refuses a backup from another
major. Restore it with the package that made it, then upgrade.

## Backups

```sh
./bibleever backup                     # writes $BACKUP_DIR/<time>/, keeps BACKUP_KEEP (14)
./bibleever verify-backup <dir>        # checksums, the dump is readable, the base backup is readable
```

A backup holds the database twice (`base.tar.gz`, physical; `postgres.dump`, logical), `roles.sql`, the database
settings, the media with their extended attributes (`storage.tar`) and their list, exact row counts of every table
(`counts.tsv`), the migration history, the running release and its bundle, the `.env` and `docker-compose.yml`, and
`SHA256SUMS`. **It holds the install's secrets:** keep copies only where only you can read them.

Nightly, from the install user's crontab, with an off-site copy (`pull-backup.sh` on another Linux machine, or
`pull-backup.ps1` on Windows, through a key that can run only `backup-serve.sh`):

```
30 3 * * * cd /opt/bibleever && ./bibleever backup >> "$(grep ^DATA_ROOT= .env | cut -d= -f2)/backups/backup.log" 2>&1
```

## Restoring, and moving to another server

```sh
./bibleever restore <backup-dir> --yes
```

The same command restores on this server or on a new one (of either architecture: the backups are portable between
amd64 and arm64, which CI tests). It stops the stack, sets the current database, settings and media aside (renamed
`.before-restore-<time>`, never deleted), unpacks the backup, takes the data's secrets and keys from the backup's `env`
(so passwords, sessions and push subscriptions keep working) and keeps this server's own settings (address, paths, way
in). It refills the release for this server's address, compares every table's row count, the migration history and the
media list with the backup, applies any newer migrations and checks health.

**Moving servers:** install the files and `./bibleever init` on the new server. On the old one, `./bibleever stop
edge` (the site closes to visitors, so nobody writes after the backup; the database keeps running), then `./bibleever
backup`. Copy that backup over, `./bibleever restore <dir> --yes` on the new server, point the tunnel (or DNS) at it,
and check the site. If the new server fails, `./bibleever up` on the old one opens it again, unchanged.

**Power loss:** every service has `restart: unless-stopped` and Docker starts at boot. If the data disk didn't mount,
the containers refuse to start (`create_host_path: false`) instead of creating an empty database on the system disk:
fix the mount, then `./bibleever up`.

## Moving from Supabase

`./bibleever export-supabase <env-file> <dir>` (read-only, one consistent snapshot) and `./bibleever import-supabase
<dir> --yes` (into a fresh install only) move the accounts, sign-in data and every app table; `./bibleever media copy`
moves the files; `./bibleever compare-exports <earlier> <later>` lists the rows written between two snapshots (exports
or backups). The env file holds two lines, kept private: `SUPABASE_DB_URL` (the project's **session pooler** URI, which
works over IPv4) and `SUPABASE_DB_CA` (the path of the project's CA certificate; the export refuses an unverified
connection). The whole procedure, with verification, cutover and rollback: `docs/ops/SELF_HOST_MIGRATION.md`.

## Monitoring

- `./bibleever monitor [https://site]`: the page, `/api/ready` (server and database) and a media file (Storage), 3
  tries each. It prints one line, exits 1 when something is down, and posts to `ALERT_WEBHOOK_URL` (Slack- or
  Discord-style JSON) when the state changes. **Run it from another machine** (the site being down shouldn't silence
  its own alarm), from cron:

  ```
  */5 * * * * cd /opt/bibleever && ./bibleever monitor https://bible.example.org >> /var/tmp/bibleever-monitor.log 2>&1
  ```

  It needs only `curl` and an `.env` with `ALERT_WEBHOOK_URL` (and `MONITOR_STATE`, a writable file), not Docker.
  An outside pinger (Uptime Kuma, UptimeRobot, Healthchecks) watching the same three URLs does the same job.
- GitHub's `uptime.yml` is a second opinion only: GitHub starts scheduled workflows late or skips them (measured on 5
  Dec 2026: one run in about 11 hours).
- On the server: `docker stats`, `./bibleever health`, and the `WARNING disk` line `backup` writes above 85 % full.

## Upgrading an install from before this layout (Arcellite, 4 Dec 2026)

That install has fixed container names (`bibleever-app`…), its own network `bibleever_net`, the old scripts
(`setup-env.sh`, `release.sh`, `migrate.sh`, `backup.sh`) and the tunnel routes `/auth|rest|realtime|storage/v1` to
`bibleever-api-gw` and the rest to `bibleever-app`. CI repeats this upgrade on both architectures (`lifecycle.sh old-install`, `upgrade`).

1. Take a backup with the old `backup.sh`, and copy it off the server.
2. Unpack the install package over the old folder (`tar -xzf <package> --strip-components=1`; it has no `.env`, so
   yours stays), and delete the old scripts.
3. `./bibleever init` adds the settings `.env` lacks without changing any it has. Set `DATA_ROOT` (the old data
   folder), `INGRESS=tunnel`, `SITE_MODE=private` and the Access settings, and `MEDIA_PROFILE=private-personal` if it
   used that profile. Run `./bibleever check`.
4. `./bibleever upgrade release/bibleever-<sha>-private-personal.tar.gz` (the package built with
   `--profile private-personal`). The first `migrate` copies the old migration
   history (`supabase_migrations.schema_migrations`) into `app_private.migrations`; it never deletes the old table.
5. In Cloudflare, change the tunnel to **one** public hostname with service `http://edge:8080` (the old container
   names no longer exist), then check the site.
6. The old network `bibleever_net` stays, unused: remove it with `docker network rm bibleever_net` once nothing uses it.

## An install from before packages (6 Dec 2026)

Tools older than the install package don't know the package format. Unpack the package over the install folder once
(`tar -xzf <package> --strip-components=1`; your `.env` and data stay), run `./bibleever init` and `./bibleever check`,
then `./bibleever upgrade release/bibleever-<sha>-<profile>.tar.gz`. Every later upgrade is `./bibleever upgrade <package>`.

## Trying it on Windows (Docker Desktop)

The whole package can be installed and tested on a Windows computer with Docker Desktop, with synthetic data only and
nothing published on the host. From Git Bash in a checkout:

```sh
# build the package from the committed branch (inside a small Linux helper container)
deploy/selfhost/test/docker-desktop.sh D:/be-local sh -c 'git clone -q --depth 1 --branch <branch> "file://$GITDIR" "$W/src"   && cd "$W/src" && deploy/selfhost/bibleever package --out "$W/pkg"'
# install an older bundle, upgrade it with the package, back up, export, import, copy media, restore into a second install
deploy/selfhost/test/docker-desktop.sh D:/be-local sh deploy/selfhost/test/package-test.sh "$W/pkg/<package>" <older bundle>
```

`docker-desktop.sh` mounts every folder at the path Docker Desktop's engine uses (`/run/desktop/mnt/host/<drive>/…`), so
`./bibleever` can hand those paths to its own containers unchanged, and keeps media in a Docker volume (a Windows folder
can't keep the extended attributes Storage needs). Put the work folder on a drive with room: two installs, their
backups and the images need about 15 GB.

## Secrets

`.env` is mode 600 and is never printed (`check` and every command print names, counts and checks only), committed
(`.gitignore`) or copied anywhere except into backups. Paid providers (DeepSeek, ElevenLabs, Fish, xAI) stay off unless
their keys **and** budgets are set.
