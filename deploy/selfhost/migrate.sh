#!/bin/sh
# Applies the app's database migrations (supabase/migrations in the current release) to the local database, in order,
# each in one transaction, recording each in supabase_migrations.schema_migrations like the Supabase CLI does.
# Run after the stack is up and Storage is healthy (some migrations create Storage buckets and policies).
#   sh migrate.sh [--dry]
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
set -a; . "$HERE/.env"; set +a
DIR="$DATA_ROOT/releases/current/supabase/migrations"
PSQL="docker exec -i bibleever-db psql -X -q -v ON_ERROR_STOP=1 -U supabase_admin -d postgres"
$PSQL -c "create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);" >/dev/null
applied=$($PSQL -At -c "select version from supabase_migrations.schema_migrations")
todo=0
for f in $(ls "$DIR"/*.sql | sort); do
  base=$(basename "$f" .sql); ver=${base%%_*}; name=${base#*_}
  echo "$applied" | grep -qx "$ver" && continue
  todo=$((todo + 1))
  if [ "${1:-}" = "--dry" ]; then echo "would apply $base"; continue; fi
  echo "applying $base"
  { echo "begin;"; cat "$f"; echo; echo "insert into supabase_migrations.schema_migrations(version, name) values ('$ver', '$name');"; echo "commit;"; } | $PSQL
done
echo "$todo migration(s) $( [ "${1:-}" = "--dry" ] && echo "to apply" || echo "applied")"
