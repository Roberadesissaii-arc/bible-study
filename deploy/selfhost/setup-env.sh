#!/bin/sh
# Writes /opt/docker/bibleever/.env with fresh local secrets (mode 600). Prints only the names it wrote, never a value.
# Refuses to overwrite an existing .env: the database's passwords and the JWT secret must not change under it.
#   sh setup-env.sh [path/to/.env]
set -eu
ENV_FILE="${1:-$(dirname "$0")/.env}"
[ -e "$ENV_FILE" ] && { echo "refusing: $ENV_FILE already exists" >&2; exit 1; }
command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }

b64url() { openssl enc -base64 -A | tr '+/' '-_' | tr -d '='; }
jwt() { # role, secret
  h=$(printf '%s' '{"alg":"HS256","typ":"JWT"}' | b64url)
  iat=$(date +%s); exp=$((iat + 5 * 365 * 24 * 3600))
  p=$(printf '{"role":"%s","iss":"supabase","iat":%s,"exp":%s}' "$1" "$iat" "$exp" | b64url)
  s=$(printf '%s' "$h.$p" | openssl dgst -binary -sha256 -hmac "$2" | b64url)
  printf '%s.%s.%s' "$h" "$p" "$s"
}

JWT_SECRET=$(openssl rand -hex 32)
umask 077
cat > "$ENV_FILE" <<EOF
# Bible Ever on Arcellite. Generated $(date -u +%Y-%m-%dT%H:%M:%SZ). Never commit or print this file.
DATA_ROOT=/mnt/backup/bibleever
PUBLIC_URL=https://home.bibleever.com

POSTGRES_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$JWT_SECRET
JWT_EXPIRY=3600
ANON_KEY=$(jwt anon "$JWT_SECRET")
SERVICE_ROLE_KEY=$(jwt service_role "$JWT_SECRET")
SECRET_KEY_BASE=$(openssl rand -base64 48 | tr -d '\n')
REALTIME_DB_ENC_KEY=$(openssl rand -hex 8)
DASHBOARD_PASSWORD=$(openssl rand -hex 24)

# sign-up: owner-only site, so new accounts need a confirmed email (through Resend)
DISABLE_SIGNUP=false
ENABLE_EMAIL_AUTOCONFIRM=false
SMTP_ADMIN_EMAIL=no-reply@bibleever.com
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASS=
SMTP_SENDER_NAME="Bible Ever"
RATE_LIMIT_EMAIL_SENT=30

# Cloudflare: the tunnel token for this install's own tunnel, and the Access application's AUD tag
TUNNEL_TOKEN=
# ACCESS_TEAM_DOMAIN is https://<team>.cloudflareaccess.com: the Zero Trust team that owns the Access application
ACCESS_TEAM_DOMAIN=
ACCESS_AUD=
EOF
chmod 600 "$ENV_FILE"
echo "wrote $ENV_FILE (mode 600):"
grep -oE '^[A-Z_]+=' "$ENV_FILE" | tr -d '=' | tr '\n' ' '; echo
echo "still empty (fill in by hand, without printing): SMTP_PASS TUNNEL_TOKEN ACCESS_AUD"
