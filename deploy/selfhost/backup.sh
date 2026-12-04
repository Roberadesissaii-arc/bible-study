#!/bin/sh
# Nightly backup of the self-hosted install into ${DATA_ROOT}/backups/<UTC time>/:
#   base.tar.gz    a physical copy of the whole database (pg_basebackup): restores exactly, on the same Postgres image
#   postgres.dump  a logical dump of every schema (auth and storage included), checked with pg_restore --list
#   roles.sql      the roles, without passwords
#   storage.tar    the Storage files, with the extended attributes Storage keeps their content type in
#   release.tar.gz the live app release (releases/current, named in `release`), so a restore brings back exactly what ran
#   env            this install's .env (secrets; mode 600), so a restore keeps the same keys and sessions
#   docker-compose.yml and SHA256SUMS
# Keeps the newest $KEEP. This copy is on the same SSD as the data: pull-backup.ps1 on the owner's PC copies each one off.
#   sh backup.sh            (cron: 30 3 * * * sh /opt/docker/bibleever/backup.sh >> /mnt/backup/bibleever/backups/backup.log 2>&1)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
set -a; . "$HERE/.env"; set +a
KEEP=${KEEP:-14}
OUT="$DATA_ROOT/backups/$(date -u +%Y-%m-%dT%H-%M-%SZ)"
umask 077
mkdir -p "$OUT"
docker exec bibleever-db pg_basebackup -U supabase_admin -D - -Ft -X fetch -z > "$OUT/base.tar.gz"
docker exec bibleever-db pg_dumpall -U supabase_admin --roles-only --no-role-passwords > "$OUT/roles.sql"
docker exec bibleever-db pg_dump -U supabase_admin -d postgres -Fc -Z 6 > "$OUT/postgres.dump"
docker exec -i bibleever-db pg_restore --list < "$OUT/postgres.dump" > "$OUT/postgres.list"
tar --xattrs --xattrs-include='user.*' -C "$DATA_ROOT" -cf "$OUT/storage.tar" storage
REL=$(readlink -f "$DATA_ROOT/releases/current")
basename "$REL" > "$OUT/release"
tar -C "$(dirname "$REL")" -czf "$OUT/release.tar.gz" "$(basename "$REL")"
cp "$HERE/.env" "$OUT/env"
cp "$HERE/docker-compose.yml" "$OUT/"
( cd "$OUT" && sha256sum base.tar.gz roles.sql postgres.dump storage.tar release release.tar.gz env docker-compose.yml > SHA256SUMS )
echo "$(date -u +%FT%TZ) backup ok: $OUT $(du -sh "$OUT" | cut -f1), $(grep -c ' TABLE DATA ' "$OUT/postgres.list") tables, release $(cat "$OUT/release")"
ls -1d "$DATA_ROOT"/backups/20*/ | sort | head -n -"$KEEP" | xargs -r rm -rf
# disk alert: say it loudly when the SSD or the microSD card passes 85 %
for m in "$DATA_ROOT" /var/lib/docker; do
  use=$(df -P "$m" | awk 'NR==2{gsub("%","",$5); print $5}')
  [ "$use" -ge 85 ] && echo "WARNING disk $m at ${use}%" >&2 || true
done
