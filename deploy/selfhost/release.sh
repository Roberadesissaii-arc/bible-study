#!/bin/sh
# Installs a release bundle built by .github/workflows/selfhost-bundle.yml into ${DATA_ROOT}/releases/<sha>, fills in
# this install's public Supabase address and anon key (the build has placeholders), and points
# ${DATA_ROOT}/releases/current at it. Keeps the previous releases for rollback. Doesn't restart anything.
#   sh release.sh bibleever-<sha>-arm64.tar.gz      then: docker compose -p bibleever up -d app
#   rollback: ln -sfn <older sha dir> ${DATA_ROOT}/releases/current && docker compose -p bibleever restart app
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
TARBALL=$(readlink -f "$1")
set -a; . "$HERE/.env"; set +a
REL="$DATA_ROOT/releases"
mkdir -p "$REL"
TMP=$(mktemp -d "$REL/.incoming.XXXXXX")
trap 'rm -rf "$TMP"' EXIT
tar -xzf "$TARBALL" -C "$TMP"
SHA=$(cut -c1-7 "$TMP/RELEASE")
DEST="$REL/$SHA"
[ -e "$DEST" ] && { echo "release $SHA is already installed at $DEST" >&2; exit 1; }

# fill the placeholders in the built files, and drop their stale .br/.gz copies (rewritten below)
docker run --rm --user "$(id -u):$(id -g)" -v "$TMP:/r" -w /r -e URL="$PUBLIC_URL" -e KEY="$ANON_KEY" node:24.22.3-bookworm-slim node -e '
  const fs = require("fs"), path = require("path"), zlib = require("zlib");
  const A = "https://be-supabase-url.invalid", B = "be-supabase-public-key-placeholder";
  let n = 0;
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), s = fs.statSync(p);
    if (s.isDirectory()) { walk(p); continue; }
    if (!/\.(js|mjs|html|json|css)$/.test(f)) continue;
    const t = fs.readFileSync(p, "utf8"); if (!t.includes(A) && !t.includes(B)) continue;
    const out = t.split(A).join(process.env.URL).split(B).join(process.env.KEY);
    fs.writeFileSync(p, out); n++;
    for (const ext of [".br", ".gz"]) fs.rmSync(p + ext, { force: true });
    const buf = Buffer.from(out);
    fs.writeFileSync(p + ".br", zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
    fs.writeFileSync(p + ".gz", zlib.gzipSync(buf, { level: 9 }));
  } })("dist");
  if (n === 0) { console.error("no placeholders found: is this a self-host bundle?"); process.exit(1); }
  console.log("filled in " + n + " files");
'
mkdir -p "$TMP/.data"
chmod -R a+rX "$TMP"
mv "$TMP" "$DEST"
trap - EXIT
ln -sfn "$DEST" "$REL/current.new" && mv -T "$REL/current.new" "$REL/current"
echo "installed $SHA; current -> $DEST"
ls -1dt "$REL"/*/ | tail -n +4 | sed 's/^/older release (remove by hand when no longer needed): /'
