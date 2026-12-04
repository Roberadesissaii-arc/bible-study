#!/bin/sh
# Nightly backup of the self-hosted install: the whole database (roles + a custom-format dump of every schema,
# auth and storage metadata included) and the Storage files, into ${DATA_ROOT}/backups/<UTC time>/.
# Verifies the dump is readable (pg_restore --list) and writes SHA256SUMS. Keeps the newest $KEEP.
# This copy is on the same SSD as the data: pull-backup.ps1 on the owner's PC copies each one off the server.
#   sh backup.sh            (cron: 30 3 * * * sh /opt/docker/bibleever/backup.sh >> /mnt/backup/bibleever/backups/backup.log 2>&1)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
set -a; . "$HERE/.env"; set +a
KEEP=${KEEP:-14}
OUT="$DATA_ROOT/backups/$(date -u +%Y-%m-%dT%H-%M-%SZ)"
mkdir -p "$OUT"
umask 077
docker exec bibleever-db pg_dumpall -U supabase_admin --roles-only --no-role-passwords > "$OUT/roles.sql"
docker exec bibleever-db pg_dump -U supabase_admin -d postgres -Fc -Z 6 > "$OUT/postgres.dump"
docker exec -i bibleever-db pg_restore --list < "$OUT/postgres.dump" > "$OUT/postgres.list"
tar -C "$DATA_ROOT" -cf "$OUT/storage.tar" storage
cp "$HERE/docker-compose.yml" "$OUT/"
( cd "$OUT" && sha256sum roles.sql postgres.dump storage.tar docker-compose.yml > SHA256SUMS )
echo "$(date -u +%FT%TZ) backup ok: $OUT $(du -sh "$OUT" | cut -f1), $(grep -c ' TABLE DATA ' "$OUT/postgres.list") tables"
ls -1d "$DATA_ROOT"/backups/20*/ | sort | head -n -"$KEEP" | xargs -r rm -rf
# disk alert: say it loudly when the SSD or the microSD card passes 85 %
for m in "$DATA_ROOT" /var/lib/docker; do
  use=$(df -P "$m" | awk 'NR==2{gsub("%","",$5); print $5}')
  [ "$use" -ge 85 ] && echo "WARNING disk $m at ${use}%" >&2 || true
done
