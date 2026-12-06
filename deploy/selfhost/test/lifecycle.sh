#!/bin/sh
# Lifecycle tests of the portable self-host stack on a throwaway Linux machine with Docker (CI: selfhost-portable.yml).
# Synthetic data only. Each phase leaves the machine ready for the next:
#   old-install <old-bundle>       an install made the way the Arcellite one was (deploy/selfhost at 40f4b2f, its scripts)
#   upgrade <new-bundle>           move it to the portable layout with ./bibleever upgrade; every account and file kept
#   rollback                       the app back to the old release and forward again
#   backup <out-dir>               ./bibleever backup, verify-backup, and copy it (with the test state) for other machines
#   fresh <new-bundle>             a second, fresh install (https ingress on https://localhost) + the security suites
#   restore <backup-dir>           restore a backup into the fresh install (another address, another project)
#   resources                      memory per service with the Raspberry Pi sized limits, under a short load
set -eu
REPO=$(CDPATH='' cd -- "$(dirname -- "$0")/../../.." && pwd); SRC="$REPO/deploy/selfhost"
NODE=node:24.22.3-bookworm-slim
A=/opt/docker/bibleever            # the old layout's install folder and project "bibleever"
B=/opt/be-b                         # the fresh install: project be-b, data in /srv/be-b
STATE=${STATE:-/tmp/be-state}; mkdir -p "$STATE"
say() { printf '\n== %s\n' "$*"; }
envget() { sed -n "s/^$2=//p" "$1/.env" | tail -n 1; }
setv() { if grep -q "^$2=" "$1/.env"; then sed -i "s|^$2=.*|$2=$3|" "$1/.env"; else printf '%s=%s\n' "$2" "$3" >> "$1/.env"; fi; }
data() { # install-dir mode network base
  docker run --rm --network "$3" -v "$SRC/test:/t:ro" -v "$STATE:/state" "$NODE" \
    node /t/data.mjs "$2" "$4" "$(envget "$1" ANON_KEY)" "$(envget "$1" SERVICE_ROLE_KEY)" /state/state.json
}
dbc() { docker ps -q --filter "label=com.docker.compose.project=$1" --filter label=com.docker.compose.service=db; }
psql_in() { docker exec -i "$1" psql -X -At -U supabase_admin -d postgres -c "$2"; }
wait_up() { # project
  for _ in $(seq 1 120); do
    bad=$(docker ps -a --filter "label=com.docker.compose.project=$1" --format '{{.Names}} {{.Status}}' | grep -v -e '(healthy)' -e 'Exited (0)' | grep -c . || true)
    [ "$bad" = 0 ] && return 0; sleep 5
  done
  docker ps -a --filter "label=com.docker.compose.project=$1"; return 1
}

phase=${1:?phase}; shift
case "$phase" in
old-install)
  say "an install in the older layout (deploy/selfhost at 40f4b2f: setup-env.sh, release.sh, migrate.sh)"
  rm -rf /tmp/oldsrc && mkdir /tmp/oldsrc && git -C "$REPO" archive 40f4b2f deploy/selfhost | tar -x -C /tmp/oldsrc
  sudo mkdir -p /mnt/backup/bibleever/db/data /mnt/backup/bibleever/db/config /mnt/backup/bibleever/storage /mnt/backup/bibleever/releases "$A"
  sudo chown -R "$(id -u):$(id -g)" /mnt/backup/bibleever "$A"
  cp -r /tmp/oldsrc/deploy/selfhost/. "$A/"
  sh "$A/setup-env.sh" >/dev/null
  setv "$A" ENABLE_EMAIL_AUTOCONFIRM true
  sh "$A/release.sh" "$1"
  ( cd "$A" && docker compose -p bibleever up -d db-config-init db auth rest realtime storage api-gw )
  wait_up bibleever
  sh "$A/migrate.sh"
  ( cd "$A" && docker compose -p bibleever up -d app )
  wait_up bibleever
  # the old layout reached the services through the tunnel's path rules; a router stands in for it here
  docker run -d --name old-router --network bibleever_net -v "$SRC/edge/Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2.10-alpine >/dev/null
  sleep 3
  data "$A" seed bibleever_net http://old-router:8080
  data "$A" check bibleever_net http://old-router:8080
  psql_in bibleever-db "select count(*) from supabase_migrations.schema_migrations" > "$STATE/old-history-count"
  docker rm -f old-router >/dev/null
  echo "old layout: $(cat "$STATE/old-history-count") migrations recorded by version; release $(basename "$(readlink -f /mnt/backup/bibleever/releases/current)")"
  ;;
upgrade)
  say "upgrade to the portable layout (same folder, same data)"
  cp -r "$SRC/." "$A/"
  "$A/bibleever" init
  setv "$A" INGRESS none; setv "$A" SITE_MODE public; setv "$A" MIN_FREE_GB 2
  "$A/bibleever" upgrade "$1"
  data "$A" check bibleever_default http://edge:8080
  n_files=$(ls /mnt/backup/bibleever/releases/current/supabase/migrations | grep -c '\.sql$')
  n_rec=$(psql_in "$(dbc bibleever)" "select count(*) from app_private.migrations")
  n_old=$(psql_in "$(dbc bibleever)" "select count(*) from supabase_migrations.schema_migrations")
  echo "migrations: $n_files files, $n_rec recorded by name; the old history still has $n_old (was $(cat "$STATE/old-history-count"))"
  [ "$n_files" = "$n_rec" ] && [ "$n_old" = "$(cat "$STATE/old-history-count")" ]
  psql_in "$(dbc bibleever)" "select name from app_private.migrations where name like '%dashboard_audience%'" | grep -qx 20261214000000_dashboard_audience.sql
  "$A/bibleever" migrate --dry | tail -n 1 | grep -q '^0 migration'
  "$A/bibleever" check || true
  "$A/bibleever" health
  ;;
rollback)
  say "rollback of the app to the older release, then forward"
  new=$(basename "$(readlink -f /mnt/backup/bibleever/releases/current)")
  "$A/bibleever" rollback
  [ "$(basename "$(readlink -f /mnt/backup/bibleever/releases/current)")" != "$new" ]
  data "$A" check bibleever_default http://edge:8080
  "$A/bibleever" rollback "$new"
  [ "$(basename "$(readlink -f /mnt/backup/bibleever/releases/current)")" = "$new" ]
  data "$A" check bibleever_default http://edge:8080
  ;;
backup)
  say "backup, verify, and keep a copy for the other machines"
  "$A/bibleever" backup
  b=$(ls -1d /mnt/backup/bibleever/backups/20*/ | tail -n 1)
  "$A/bibleever" verify-backup "$b"
  mkdir -p "$1"; cp -r "$b" "$1/backup"; cp "$STATE/state.json" "$1/state.json"
  ;;
fresh)
  say "a fresh install: https on https://localhost (Caddy's test certificate), project be-b"
  sudo mkdir -p "$B" /srv/be-b; sudo chown -R "$(id -u):$(id -g)" "$B" /srv/be-b
  cp -r "$SRC/." "$B/"
  "$B/bibleever" init --public-url https://localhost --data-root /srv/be-b --ingress https --site-mode public
  setv "$B" COMPOSE_PROJECT_NAME be-b; setv "$B" ACME_EMAIL ops@example.test; setv "$B" ENABLE_EMAIL_AUTOCONFIRM true
  setv "$B" MIN_FREE_GB 2; setv "$B" RATE_LIMIT_ANONYMOUS_USERS 1000
  "$B/bibleever" check
  "$B/bibleever" install "$1"
  # the published ports: only the https entrance, only 80 and 443
  docker ps --filter label=com.docker.compose.project=be-b --format '{{.Names}} {{.Ports}}' | tee "$STATE/ports.txt"
  [ "$(grep -c -- '->' "$STATE/ports.txt")" = 1 ] && grep -- '->' "$STATE/ports.txt" | grep -q https
  ! docker ps --filter label=com.docker.compose.project=bibleever --format '{{.Ports}}' | grep -q -- '->'
  ca=/srv/be-b/https/caddy/pki/authorities/local/root.crt
  for _ in $(seq 1 30); do sudo test -f "$ca" && break; sleep 2; done
  sudo cp "$ca" "$STATE/caddy-root.crt"; sudo chmod 644 "$STATE/caddy-root.crt"
  curl -fsS --cacert "$STATE/caddy-root.crt" https://localhost/api/ready; echo
  curl -fsS -o /dev/null -w 'http → %{http_code} %{redirect_url}\n' http://localhost/
  # the visitor's address can't be chosen by the visitor
  seen=$(curl -fsS --cacert "$STATE/caddy-root.crt" -H 'X-Forwarded-For: 6.6.6.6' -H 'CF-Connecting-IP: 7.7.7.7' -H 'X-Client-IP: 8.8.8.8' https://localhost/edge-ip)
  echo "address seen with forged headers: $seen"; case "$seen" in 6.6.6.6|7.7.7.7|8.8.8.8|'') exit 1 ;; esac
  # the security suites against this install's router. They refuse any address but http://127.0.0.1:<port> (so they can
  # never be pointed at production), so a throwaway forwarder gives them one, on loopback only, for the run.
  docker run -d --rm --name be-b-suites --network be-b_default -p 127.0.0.1:18080:18080 caddy:2.10-alpine     caddy reverse-proxy --from :18080 --to edge:8080 >/dev/null
  for _ in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:18080/edge-health && break; sleep 1; done
  ( cd "$REPO" && export API=http://127.0.0.1:18080 PUB="$(envget "$B" ANON_KEY)" SEC="$(envget "$B" SERVICE_ROLE_KEY)"
    for s in hardening-test plan-views-test together-test push-test app-installs-test teaching-views-test sync-tombstones-test huddle-test; do
      # One retry, reported as such: on a freshly started stack the first live-update check can miss while Realtime
      # warms up (a known, documented flake). A suite that fails twice fails the run.
      echo "-- $s"; node "scripts/$s.mjs" "$API" "$PUB" "$SEC" > "$STATE/$s.log" 2>&1 && tail -n 1 "$STATE/$s.log" || {
        tail -n 25 "$STATE/$s.log"; echo "   $s failed once; running it again"
        node "scripts/$s.mjs" "$API" "$PUB" "$SEC" > "$STATE/$s.retry.log" 2>&1 && { tail -n 1 "$STATE/$s.retry.log"; echo "$s passed on its second run" >> "$STATE/suite-retries"; } ||
          { tail -n 25 "$STATE/$s.retry.log"; echo "$s FAILED" >> "$STATE/suite-failures"; }; }
    done
    echo "-- session-move-test"; node scripts/session-move-test.mts "$API" "$PUB" https://localhost > "$STATE/session-move-test.log" 2>&1 && tail -n 1 "$STATE/session-move-test.log" || { cat "$STATE/session-move-test.log"; echo "session-move-test FAILED" >> "$STATE/suite-failures"; } )
  docker stop be-b-suites >/dev/null
  [ ! -f "$STATE/suite-retries" ] || cat "$STATE/suite-retries"
  [ ! -f "$STATE/suite-failures" ] || { cat "$STATE/suite-failures"; exit 1; }
  "$B/bibleever" health
  ;;
restore)
  say "restore a backup into the fresh install (another address and project: a server move)"
  sudo cp "$1/state.json" "$STATE/state.json"   # the data container wrote the old one as root
  "$B/bibleever" restore "$1/backup" --yes
  data "$B" check be-b_default http://edge:8080
  grep -rqs "https://localhost" /srv/be-b/releases/current/dist/assets && ! grep -rqs "home.bibleever.com" /srv/be-b/releases/current/dist/assets
  curl -fsS --cacert "$STATE/caddy-root.crt" https://localhost/api/ready; echo
  ;;
resources)
  say "memory with the Raspberry Pi sized limits (project bibleever), idle and under load"
  docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}\t{{.CPUPerc}}' | grep '^bibleever' | sort | tee "$STATE/stats-idle.tsv"
  ( while :; do docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}\t{{.CPUPerc}}' | grep '^bibleever'; sleep 2; done ) > "$STATE/stats-load.tsv" &
  sampler=$!
  docker run --rm --network bibleever_default -v "$SRC/test:/t:ro" "$NODE" node /t/load.mjs http://edge:8080 "$(envget "$A" ANON_KEY)" 60 32 | tee "$STATE/load.txt"
  kill "$sampler"
  echo "peak memory per service under load:"
  awk -F'\t' '{ split($2, m, " / "); v = m[1]; n = v + 0; if (v ~ /GiB/) n *= 1024; else if (v ~ /KiB/) n /= 1024; if (n > p[$1]) p[$1] = n; l[$1] = m[2] } END { for (k in p) printf "  %-32s %7.0f MiB of %s\n", k, p[k], l[k] }' "$STATE/stats-load.tsv" | sort | tee "$STATE/stats-peak.txt"
  df -h /mnt/backup/bibleever | tail -n 1; du -sh /mnt/backup/bibleever/db/data /mnt/backup/bibleever/releases /mnt/backup/bibleever/backups 2>/dev/null || true
  docker system df
  ;;
*) echo "unknown phase $phase" >&2; exit 2 ;;
esac
