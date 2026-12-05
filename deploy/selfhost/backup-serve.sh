#!/bin/sh
# The only thing the PC's backup key may run (authorized_keys: restrict,command="sh /opt/docker/bibleever/backup-serve.sh").
# Read-only: lists the backups, or sends one as a tar stream. Nothing else on the server is reachable with that key.
#   list          the backup folder names
#   get <name>    one backup folder as tar on stdout
set -eu
B=/mnt/backup/bibleever/backups
NAME='^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}Z$'
# with a forced command the request arrives in SSH_ORIGINAL_COMMAND; run by hand, as arguments
set -- ${SSH_ORIGINAL_COMMAND:-$*}
case "${1:-}" in
  list) ls -1 "$B" | grep -E "$NAME" || true ;;
  get)
    n=${2:-}
    printf '%s\n' "$n" | grep -Eq "$NAME" || { echo "bad backup name" >&2; exit 2; }
    [ -f "$B/$n/SHA256SUMS" ] || { echo "no such backup" >&2; exit 2; }
    tar -C "$B/$n" -cf - . ;;
  *) echo "usage: list | get <name>" >&2; exit 2 ;;
esac
