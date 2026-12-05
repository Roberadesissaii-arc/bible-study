Copied unchanged from the official Supabase self-hosting files (Apache-2.0):
https://github.com/supabase/supabase/tree/d65dacdb74d173f73839c98c09d74ddcc88a6502/docker
- api/ ← docker/volumes/api/envoy/ (the Envoy API gateway)
- db/ ← docker/volumes/db/ (realtime.sql, webhooks.sql, roles.sql, jwt.sql, _supabase.sql)
- realtime/ ← docker/volumes/realtime/docker-entrypoint.sh
Not used here: Studio, postgres-meta, Edge Functions, Supavisor, imgproxy, analytics/logs (the app needs none of them).
To update: compare with a newer commit of that folder and bump the image tags in ../docker-compose.yml together.
