#!/bin/sh
# The whole life of an install, starting from a release package, on any Linux machine with Docker (CI on amd64 and
# arm64; on Windows through test/docker-desktop.sh). Synthetic accounts, rows and media only. Nothing is published on
# the host. Two installs: A (project be-pkg-a) and B (be-pkg-b).
#
#   deploy/selfhost/test/package-test.sh <package.tar.gz> <older-bundle.tar.gz>
#
#   1  the package: checksums, its contents, nothing private in it
#   2  A: the package's tools with an OLDER release, synthetic data
#   3  A: ./bibleever upgrade <package> (new tools, new release, its migrations), then rollback and forward
#   4  A: the security suites, the session-move test, the data again
#   5  A: backup, verify-backup
#   6  A as a stand-in for Supabase: export-supabase over verified TLS
#   7  B: a fresh install from the package alone (every migration on an empty database)
#   8  B: import-supabase, then the media through A's Storage API (media list/copy/verify --deep), then the data
#   9  B: runs without Supabase Cloud or Render (no project address, no Render host, in the release or any container)
#  10  B: A's backup restored into it (a move to another server, another address)
#
# Environment: ROOT (work folder, default /tmp/be-pkg), MEDIA_PARENT (a folder whose filesystem keeps extended
# attributes, default $ROOT), REPO (a checkout with node_modules, for the suites; default this one), KEEP=1 leaves B
# running at the end.
set -eu
PKG=$(readlink -f "${1:?usage: package-test.sh <package.tar.gz> <older-bundle.tar.gz>}"); OLD=$(readlink -f "${2:?give an older bundle}")
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
REPO=${REPO:-$(CDPATH='' cd -- "$HERE/../../.." && pwd)}
ROOT=${ROOT:-/tmp/be-pkg}; MEDIA_PARENT=${MEDIA_PARENT:-$ROOT}
NODE=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
CADDY=caddy:2.10-alpine@sha256:4c6e91c6ed0e2fa03efd5b44747b625fec79bc9cd06ac5235a779726618e530d
A=$ROOT/a; B=$ROOT/b; ST=$ROOT/state
step() { printf '\n== %s\n' "$*"; }
fail() { printf 'FAILED: %s\n' "$*" >&2; exit 1; }
envget() { sed -n "s/^$2=//p" "$1/.env" | tail -n 1; }
setv() { if grep -q "^$2=" "$1/.env"; then sed -i "s|^$2=.*|$2=$3|" "$1/.env"; else printf '%s=%s\n' "$2" "$3" >> "$1/.env"; fi; }
dbc() { docker ps -q --filter "label=com.docker.compose.project=$1" --filter label=com.docker.compose.service=db; }
psql_in() { docker exec -i "$1" psql -X -At -U supabase_admin -d postgres -c "$2"; }
data() { # install mode state-file
  docker run --rm --network "$(envget "$1" COMPOSE_PROJECT_NAME)_default" -v "$HERE:/t:ro" -v "$(dirname "$3"):/s" "$NODE" \
    node /t/data.mjs "$2" http://edge:8080 "$(envget "$1" ANON_KEY)" "$(envget "$1" SERVICE_ROLE_KEY)" "/s/$(basename "$3")"
}
rel_id() { basename "$(readlink -f "$(envget "$1" DATA_ROOT)/releases/current")"; }
migrations_match() { # install: every migration file of the current release is recorded, and nothing is pending
  _n_files=$(ls "$(envget "$1" DATA_ROOT)/releases/current/supabase/migrations" | grep -c '\.sql$')
  _n_rec=$(psql_in "$(dbc "$(envget "$1" COMPOSE_PROJECT_NAME)")" "select count(*) from app_private.migrations")
  echo "migrations: $_n_files in the release, $_n_rec recorded"
  [ "$_n_files" = "$_n_rec" ] || fail "migration history doesn't match the release"
  "$1/bibleever" migrate --dry | tail -n 1 | grep -q '^0 migration' || fail "migrations still pending"
}
new_install() { # dir project url
  mkdir -p "$1" "$ROOT/data-$2" "$MEDIA_PARENT/media-$2" "$ROOT/backups-$2"
  tar -xzf "$PKG" -C "$1" --strip-components=1
  ( cd "$1" && sha256sum -c --quiet SHA256SUMS ) || fail "a file in the package doesn't match its checksum"
  "$1/bibleever" init --public-url "$3" --data-root "$ROOT/data-$2" --ingress none --site-mode public >/dev/null
  setv "$1" COMPOSE_PROJECT_NAME "be-pkg-$2"; setv "$1" MEDIA_ROOT "$MEDIA_PARENT/media-$2"; setv "$1" BACKUP_DIR "$ROOT/backups-$2"
  setv "$1" ENABLE_EMAIL_AUTOCONFIRM true; setv "$1" MIN_FREE_GB 2; setv "$1" RATE_LIMIT_ANONYMOUS_USERS 1000
  "$1/bibleever" init >/dev/null
}
mkdir -p "$ROOT" "$ST"

step "1. the package"
( cd "$(dirname "$PKG")" && sha256sum -c "$(basename "$PKG").sha256" )
NAME=$(tar -tzf "$PKG" | head -n 1 | cut -d/ -f1)
tar -tzf "$PKG" | head -n 1 | grep -qx "$NAME/PACKAGE" || fail "PACKAGE isn't the first entry"
tar -xzOf "$PKG" "$NAME/PACKAGE" > "$ST/PACKAGE"; cat "$ST/PACKAGE"
[ "$(grep -c '^image .*@sha256:[0-9a-f]\{64\} amd64,arm64$' "$ST/PACKAGE")" -ge 9 ] || fail "images not all pinned for amd64 and arm64"
! tar -tzf "$PKG" | grep -E '/\.env($|[^.])|/\.env\.[^e]' || fail "the package carries a settings file"
[ "$(tar -tzf "$PKG" | grep -c "^$NAME/release/bibleever-.*\.tar\.gz$")" = 1 ] || fail "the package must carry exactly one release"
echo "package $NAME: $(tar -tzf "$PKG" | grep -vc '/$') files, $(du -h "$PKG" | cut -f1)"

step "2. A: the package's tools, an older release, synthetic data"
new_install "$A" a http://localhost:18091
"$A/bibleever" check
# an older bundle may predate BUNDLE_PROFILE (CI's 40f4b2f); a bundle that has one ignores this
BUNDLE_PROFILE=public "$A/bibleever" install "$OLD"
OLD_ID=$(rel_id "$A"); migrations_match "$A"; OLD_N=$(ls "$(envget "$A" DATA_ROOT)/releases/current/supabase/migrations" | grep -c '\.sql$')
data "$A" seed "$ST/state.json"; data "$A" check "$ST/state.json"

step "3. A: upgrade with the package, then rollback and forward"
"$A/bibleever" upgrade "$PKG"
NEW_ID=$(rel_id "$A"); [ "$NEW_ID" != "$OLD_ID" ] || fail "still on $OLD_ID"
ls -d "$A"/.previous-tooling/*/ >/dev/null || fail "the previous tools weren't kept"
( cd "$A" && sha256sum -c --quiet SHA256SUMS ) || fail "after the upgrade the folder doesn't match the package's checksums"
[ "$(ls "$A"/release/bibleever-*.tar.gz | wc -l)" = 1 ] || fail "the folder should hold exactly the package's release"
[ "$(envget "$A" COMPOSE_PROJECT_NAME)" = be-pkg-a ] || fail ".env changed"
migrations_match "$A"; data "$A" check "$ST/state.json"
NEW_N=$(ls "$(envget "$A" DATA_ROOT)/releases/current/supabase/migrations" | grep -c '\.sql$')
echo "the upgrade applied $((NEW_N - OLD_N)) new migration(s) to a database with data"; [ "$NEW_N" -gt "$OLD_N" ] || fail "the older release already had every migration, so the upgrade applied none: use an older bundle"
"$A/bibleever" rollback; [ "$(rel_id "$A")" = "$OLD_ID" ] || fail "rollback didn't return to $OLD_ID"; data "$A" check "$ST/state.json"
"$A/bibleever" rollback "$NEW_ID"; [ "$(rel_id "$A")" = "$NEW_ID" ] || fail "forward didn't return to $NEW_ID"; data "$A" check "$ST/state.json"

step "4. A: the security suites and the session-move test"
# The suites refuse any address but http://127.0.0.1:<port>, so they run inside a forwarder's network namespace:
# nothing is published on the host.
docker rm -f be-pkg-fwd >/dev/null 2>&1 || true
docker run -d --name be-pkg-fwd --network be-pkg-a_default "$CADDY" caddy reverse-proxy --from :18080 --to edge:8080 >/dev/null
suite() { docker run --rm --network container:be-pkg-fwd -v "$REPO:$REPO" -w "$REPO" "$NODE" node "$@"; }
for _ in $(seq 1 30); do suite -e 'fetch("http://127.0.0.1:18080/edge-health").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' && break; sleep 1; done
PUB=$(envget "$A" ANON_KEY); SEC=$(envget "$A" SERVICE_ROLE_KEY); : > "$ST/suite-failures"
for s in hardening-test plan-views-test together-test push-test app-installs-test teaching-views-test sync-tombstones-test huddle-test; do
  # one retry, reported: on a freshly started stack Realtime's first live change can miss (seen on arm64)
  echo "-- $s"; if suite "scripts/$s.mjs" http://127.0.0.1:18080 "$PUB" "$SEC" > "$ST/$s.log" 2>&1; then tail -n 1 "$ST/$s.log"
  elif tail -n 15 "$ST/$s.log" && echo "   $s failed once; running it again" && suite "scripts/$s.mjs" http://127.0.0.1:18080 "$PUB" "$SEC" > "$ST/$s.retry.log" 2>&1; then tail -n 1 "$ST/$s.retry.log"; echo "   $s passed on its second run"
  else tail -n 25 "$ST/$s.retry.log"; echo "$s" >> "$ST/suite-failures"; fi
done
echo "-- session-move-test"; suite scripts/session-move-test.mts http://127.0.0.1:18080 "$PUB" http://localhost:18091 > "$ST/session-move.log" 2>&1 && tail -n 1 "$ST/session-move.log" || { cat "$ST/session-move.log"; echo session-move-test >> "$ST/suite-failures"; }
docker rm -f be-pkg-fwd >/dev/null
[ ! -s "$ST/suite-failures" ] || fail "suites failed: $(tr '\n' ' ' < "$ST/suite-failures")"
data "$A" check "$ST/state.json"

step "5. A: backup"
"$A/bibleever" backup
BK=$(ls -1d "$ROOT/backups-a"/20*/ | tail -n 1); "$A/bibleever" verify-backup "$BK"
cp "$ST/state.json" "$ST/state-at-backup.json"

step "6. A as a stand-in for Supabase: export over verified TLS"
DB=$(dbc be-pkg-a); docker network connect bridge "$DB"; IP=$(docker inspect -f '{{.NetworkSettings.Networks.bridge.IPAddress}}' "$DB")
T=$ROOT/tls; mkdir -p "$T"
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$T/ca.key" -out "$T/ca.crt" -days 2 -subj /CN=be-pkg-test-ca 2>/dev/null
openssl req -newkey rsa:2048 -nodes -keyout "$T/server.key" -out "$T/server.csr" -subj "/CN=$IP" 2>/dev/null
printf 'subjectAltName=IP:%s\n' "$IP" > "$T/ext"
openssl x509 -req -in "$T/server.csr" -CA "$T/ca.crt" -CAkey "$T/ca.key" -CAcreateserial -out "$T/server.crt" -days 2 -extfile "$T/ext" 2>/dev/null
docker exec -u root "$DB" mkdir -p /var/lib/postgresql/be-test-tls
docker cp "$T/server.crt" "$DB:/var/lib/postgresql/be-test-tls/server.crt"; docker cp "$T/server.key" "$DB:/var/lib/postgresql/be-test-tls/server.key"
docker exec -u root "$DB" sh -c 'chown -R postgres:postgres /var/lib/postgresql/be-test-tls && chmod 600 /var/lib/postgresql/be-test-tls/server.key'
psql_in "$DB" "alter system set ssl = on" >/dev/null; psql_in "$DB" "alter system set ssl_cert_file = '/var/lib/postgresql/be-test-tls/server.crt'" >/dev/null
psql_in "$DB" "alter system set ssl_key_file = '/var/lib/postgresql/be-test-tls/server.key'" >/dev/null; psql_in "$DB" "select pg_reload_conf()" >/dev/null
umask 077; printf 'SUPABASE_DB_URL=postgresql://postgres:%s@%s:5432/postgres\nSUPABASE_DB_CA=%s\n' "$(envget "$A" POSTGRES_PASSWORD)" "$IP" "$T/ca.crt" > "$ST/source-db.env"; umask 022
"$A/bibleever" export-supabase "$ST/source-db.env" "$ROOT/export"
for k in ssl ssl_cert_file ssl_key_file; do psql_in "$DB" "alter system reset $k" >/dev/null; done; psql_in "$DB" "select pg_reload_conf()" >/dev/null
docker network disconnect bridge "$DB"

step "7. B: a fresh install from the package alone"
new_install "$B" b http://localhost:18092
"$B/bibleever" check
"$B/bibleever" install
[ "$(rel_id "$B")" = "$NEW_ID" ] || fail "B runs $(rel_id "$B"), not the package's $NEW_ID"
migrations_match "$B"

step "8. B: import the export, then the media from A's Storage API"
"$B/bibleever" import-supabase "$ROOT/export" --yes
EDGE_A=$(docker ps -q --filter label=com.docker.compose.project=be-pkg-a --filter label=com.docker.compose.service=edge)
docker network connect --alias be-pkg-source be-pkg-b_default "$EDGE_A"
umask 077; printf 'SUPABASE_URL=http://be-pkg-source:8080\nSUPABASE_SERVICE_ROLE_KEY=%s\n' "$SEC" > "$ST/source-media.env"; umask 022
"$B/bibleever" media list --source-env "$ST/source-media.env" --manifest "$ST/media-manifest.json"
"$B/bibleever" media copy --source-env "$ST/source-media.env" --manifest "$ST/media-manifest.json" --yes
"$B/bibleever" media verify --manifest "$ST/media-manifest.json" --deep
docker network disconnect be-pkg-b_default "$EDGE_A"
cp "$ST/state-at-backup.json" "$ST/state-import.json"; data "$B" check "$ST/state-import.json"
"$A/bibleever" down >/dev/null 2>&1

step "9. B: no Supabase Cloud, no Render"
D=$(envget "$B" DATA_ROOT)/releases/current
! grep -rlE '[a-z]{20}\.supabase\.co|onrender\.com' "$D/dist" "$D/dist-server" || fail "the release names a hosted project or Render"
for c in $(docker ps -q --filter label=com.docker.compose.project=be-pkg-b); do
  if docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$c" | grep -qE 'supabase\.co|onrender\.com|render\.com'; then fail "a container's settings name a hosted service"; fi
done
echo "no hosted Supabase project or Render address in the release or in any of $(docker ps -q --filter label=com.docker.compose.project=be-pkg-b | wc -l) containers"
"$B/bibleever" health

step "10. B: A's backup restored into it (another server, another address)"
"$B/bibleever" restore "$BK" --yes
cp "$ST/state-at-backup.json" "$ST/state-restore.json"; data "$B" check "$ST/state-restore.json"
grep -rqs "http://localhost:18092" "$(envget "$B" DATA_ROOT)/releases/current/dist/assets" || fail "the release wasn't filled in for B's address"
! grep -rqs "http://localhost:18091" "$(envget "$B" DATA_ROOT)/releases/current/dist/assets" || fail "the release still has A's address"
migrations_match "$B"

[ "${KEEP:-}" = 1 ] || "$B/bibleever" down >/dev/null 2>&1
printf '\nall package checks passed\n'
