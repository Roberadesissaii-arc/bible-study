#!/bin/sh
# For an off-site copy: the only thing a backup key may run on this server, read-only. In ~/.ssh/authorized_keys:
#   restrict,command="sh /path/to/deploy/selfhost/backup-serve.sh" ssh-ed25519 AAAA… backup-puller
# Then pull-backup.sh (another Linux machine) or pull-backup.ps1 (Windows) copies new backups and checks them.
#   list          the backup folder names
#   get <name>    one backup folder as tar on stdout
set -eu
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
B=$(sed -n 's/^BACKUP_DIR=//p' "$HERE/.env" | tail -n 1)
[ -n "$B" ] || B="$(sed -n 's/^DATA_ROOT=//p' "$HERE/.env" | tail -n 1)/backups"
NAME='^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}Z$'
# with a forced command the request arrives in SSH_ORIGINAL_COMMAND; run by hand, as arguments
# shellcheck disable=SC2086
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
