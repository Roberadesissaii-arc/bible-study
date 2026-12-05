#!/bin/sh
# Pulls the stack images one at a time and stops if the microSD (Docker root) would drop below MIN_FREE_GB.
set -eu
cd "$(dirname "$0")"
MIN_FREE_GB=${MIN_FREE_GB:-4}
free_gb() { df -P --block-size=1G / | awk "NR==2{print \$4}"; }
for img in $(docker compose -p bibleever config --images); do
  f=$(free_gb)
  if [ "$f" -lt $((MIN_FREE_GB + 1)) ]; then echo "STOP: only ${f} GB free on / before $img"; exit 2; fi
  echo "$(date -u +%T) pulling $img (free ${f} GB)"
  docker pull -q --platform linux/arm64 "$img"
done
echo "done; free $(free_gb) GB"; df -h /
