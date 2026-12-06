#!/bin/sh
# Copies new Bible Ever backups from a server to this (Linux or macOS) machine and checks each one's SHA256SUMS. Only
# backups this machine doesn't have are copied; nothing on the server changes. The server side is backup-serve.sh.
#   sh pull-backup.sh <ssh-host> <destination-folder> [keep=14]       (cron: 0 5 * * * sh pull-backup.sh be-backup /backups/bibleever)
set -eu
HOST=${1:?usage: pull-backup.sh <ssh-host> <destination> [keep]}; DEST=${2:?give a destination folder}; KEEP=${3:-14}
umask 077; mkdir -p "$DEST"
for name in $(ssh -o BatchMode=yes "$HOST" list); do
  printf '%s\n' "$name" | grep -Eq '^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}Z$' || continue
  [ -f "$DEST/$name/SHA256SUMS.ok" ] && continue
  rm -rf "$DEST/$name.partial"; mkdir "$DEST/$name.partial"
  ssh -o BatchMode=yes "$HOST" get "$name" | tar -xf - -C "$DEST/$name.partial"
  ( cd "$DEST/$name.partial" && sha256sum -c --quiet SHA256SUMS ) || { echo "checksum mismatch in $name" >&2; exit 1; }
  touch "$DEST/$name.partial/SHA256SUMS.ok"; mv "$DEST/$name.partial" "$DEST/$name"
  echo "$(date -u +%FT%TZ) copied $name ($(du -sh "$DEST/$name" | cut -f1))"
done
ls -1d "$DEST"/20*/ 2>/dev/null | sort | head -n -"$KEEP" | while read -r old; do rm -rf "$old"; done
