#!/bin/sh
# The self-host tests on Windows with Docker Desktop (run from Git Bash). The commands run in a small Linux helper
# container that talks to Docker Desktop's engine, with every folder mounted at the path the engine itself uses
# (/run/desktop/mnt/host/<drive>/...), so ./bibleever can hand those paths to its own containers unchanged.
#
#   deploy/selfhost/test/docker-desktop.sh <work folder on a Windows drive, e.g. D:/be-local> <command> [args...]
#
# Inside: $W is the work folder, $REPO this checkout, $MEDIA_PARENT a Docker volume for media (Windows folders can't
# keep the extended attributes Storage needs), $GITDIR the main repository's .git (read-only, for packaging from git).
# Synthetic data only; nothing is published on the host.
set -eu
export MSYS_NO_PATHCONV=1
win() { # D:/x or D:\x or /d/x  ->  /run/desktop/mnt/host/d/x
  p=$(printf '%s' "$1" | tr '\\' '/')
  case "$p" in
    [A-Za-z]:/*) d=$(printf '%s' "$p" | cut -c1 | tr 'A-Z' 'a-z'); printf '/run/desktop/mnt/host/%s%s' "$d" "$(printf '%s' "$p" | cut -c3-)" ;;
    /[A-Za-z]/*) d=$(printf '%s' "$p" | cut -c2 | tr 'A-Z' 'a-z'); printf '/run/desktop/mnt/host/%s%s' "$d" "$(printf '%s' "$p" | cut -c3-)" ;;
    *) echo "give a Windows path (D:/folder)" >&2; exit 2 ;;
  esac
}
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -W 2>/dev/null || pwd)
W=$(win "${1:?usage: docker-desktop.sh <D:/work-folder> <command...>}"); shift
REPO=$(win "$(CDPATH='' cd -- "$HERE/../../.." && (pwd -W 2>/dev/null || pwd))")
GD=$(git -C "$HERE" rev-parse --git-common-dir); GITDIR=$(win "$(CDPATH='' cd -- "$GD" && (pwd -W 2>/dev/null || pwd))")
VOL=be-local-media; docker volume create "$VOL" >/dev/null; MEDIA=/var/lib/docker/volumes/$VOL/_data
docker build -q -t be-local-helper - >/dev/null <<'DOCKERFILE'
FROM docker:29-cli
RUN apk add --no-cache openssl perl coreutils curl git tar findutils && git config --system --add safe.directory '*'
DOCKERFILE
docker run --rm -i -v /var/run/docker.sock:/var/run/docker.sock \
  -v "$W:$W" -v "$REPO:$REPO" -v "$GITDIR:$GITDIR:ro" -v "$MEDIA:$MEDIA" -w "$REPO" \
  -e W="$W" -e REPO="$REPO" -e GITDIR="$GITDIR" -e MEDIA_PARENT="$MEDIA" -e ROOT="$W/pkg-test" -e TMPDIR="$W/tmp" \
  -e KEEP="${KEEP:-}" be-local-helper sh -c 'mkdir -p "$W/tmp" "$ROOT" && exec "$@"' sh "$@"
