#!/bin/sh
# Proves a backup restores, without touching the running install: checks the checksums, restores the physical database
# copy into a throwaway Postgres container with no network, compares exact row counts of every table in public, auth
# and storage with the live database, unpacks the Storage files and compares their contents and content types, unpacks
# the app release and compares it with the same release on the server, then removes everything it made.
#   sh restore-test.sh /mnt/backup/bibleever/backups/<time>      (or a copy brought back from the PC)
# The live database should be quiet while it runs (no writes), or the counts will differ for that reason alone.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
set -a; . "$HERE/.env"; set +a
B=$(readlink -f "$1")
IMG=$(docker inspect bibleever-db --format '{{.Config.Image}}')
T="$DATA_ROOT/restore-test/$(date -u +%Y%m%dT%H%M%SZ)"
NAME=bibleever-restore-test
cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  docker run --rm -v "$DATA_ROOT/restore-test:/r" node:24.22.3-bookworm-slim rm -rf "/r/$(basename "$T")" >/dev/null 2>&1 || true
}
trap cleanup EXIT
fail=0
ok() { echo "PASS  $1"; }
bad() { echo "FAIL  $1"; fail=1; }

(cd "$B" && sha256sum -c --quiet SHA256SUMS) && ok "checksums match" || bad "checksums"
mkdir -p "$T"
PGID=$(docker run --rm --entrypoint id "$IMG" -u postgres):$(docker run --rm --entrypoint id "$IMG" -g postgres)
docker run --rm -v "$DATA_ROOT/db/config:/c:ro" -v "$T:/t" --entrypoint sh "$IMG" -c 'mkdir -p /t/config && cp -a /c/. /t/config/'
# GNU tar from the node image: the Postgres image has BusyBox tar, which can't restore extended attributes
docker run --rm -v "$B:/b:ro" -v "$T:/t" node:24.22.3-bookworm-slim sh -c "
  set -e; mkdir -p /t/data /t/storage
  tar -xzf /b/base.tar.gz -C /t/data && chown -R $PGID /t/data && chmod 700 /t/data
  tar --xattrs --xattrs-include='user.*' -xf /b/storage.tar -C /t/storage"
docker run -d --name "$NAME" --network none --memory 512m -e POSTGRES_PASSWORD=unused \
  -v "$T/data:/var/lib/postgresql/data" -v "$T/config:/etc/postgresql-custom" \
  -v "$HERE/supabase/db/pg_hba.conf:/etc/postgresql/pg_hba.conf:ro" "$IMG" \
  postgres -c config_file=/etc/postgresql/postgresql.conf -c shared_buffers=64MB -c max_connections=20 >/dev/null
i=0; until docker exec "$NAME" pg_isready -U postgres -h localhost >/dev/null 2>&1; do i=$((i+1)); [ $i -gt 60 ] && break; sleep 2; done
[ $i -le 60 ] && ok "restored database starts" || bad "restored database didn't start"

COUNTS="select table_schema||'.'||table_name||' '||(xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text
  from information_schema.tables where table_schema in ('public','auth','storage') and table_type='BASE TABLE' order by 1"
docker exec bibleever-db psql -X -At -U supabase_admin -d postgres -c "$COUNTS" > "$T/live.counts"
docker exec "$NAME" psql -X -At -U supabase_admin -d postgres -c "$COUNTS" > "$T/restored.counts" || true
n=$(wc -l < "$T/live.counts"); rows=$(awk '{s+=$2} END {print s+0}' "$T/live.counts")
if [ "$n" -gt 0 ] && cmp -s "$T/live.counts" "$T/restored.counts"; then ok "row counts match in all $n tables ($rows rows)"
else bad "row counts differ:"; diff "$T/live.counts" "$T/restored.counts" | head -20; fi
docker exec "$NAME" psql -X -At -U supabase_admin -d postgres -c "select count(*) from supabase_migrations.schema_migrations" | sed 's/^/      migrations recorded: /'

# Storage: same files, same bytes, same content types (the restored copy is root-owned, so read it in a container)
sum() { docker run --rm -v "$1:/s:ro" node:24.22.3-bookworm-slim sh -c 'cd /s && find . -type f | sort | xargs -r sha256sum'; }
sum "$DATA_ROOT/storage" > "$T/live.files"; sum "$T/storage/storage" > "$T/restored.files"
f=$(wc -l < "$T/live.files")
cmp -s "$T/live.files" "$T/restored.files" && ok "Storage files match ($f files)" || bad "Storage files differ"
xa() { python3 -c 'import os,sys
for root,_,fs in sorted(os.walk(sys.argv[1])):
  for f in sorted(fs):
    p=os.path.join(root,f); print(os.path.relpath(p,sys.argv[1]), sorted((k,os.getxattr(p,k)) for k in os.listxattr(p)))' "$1"; }
xa "$DATA_ROOT/storage" > "$T/live.xattr"; xa "$T/storage/storage" > "$T/restored.xattr"
cmp -s "$T/live.xattr" "$T/restored.xattr" && ok "Storage content types kept" || bad "Storage attributes differ"
# the app release: unpacks, and is byte for byte the release of that name on the server (when it is still there)
if [ -f "$B/release.tar.gz" ]; then
  R=$(cat "$B/release")
  docker run --rm -v "$B:/b:ro" -v "$T:/t" node:24.22.3-bookworm-slim sh -c 'mkdir -p /t/release && tar -xzf /b/release.tar.gz -C /t/release'
  if [ -f "$T/release/$R/dist/index.html" ] && [ -f "$T/release/$R/dist-server/index.mjs" ]; then ok "app release $R unpacks"; else bad "app release $R incomplete"; fi
  if [ -d "$DATA_ROOT/releases/$R" ]; then
    sum "$DATA_ROOT/releases/$R" > "$T/live.release"; sum "$T/release/$R" > "$T/restored.release"
    cmp -s "$T/live.release" "$T/restored.release" && ok "app release matches the server's ($(wc -l < "$T/live.release") files)" || bad "app release differs from the server's"
  fi
else echo "      (this backup has no app release: made before 4 Dec 2026)"; fi
[ "$fail" = 0 ] && echo "restore test passed: $B" || { echo "restore test FAILED: $B"; exit 1; }
