-- Read-only checks to run on PRODUCTION before applying supabase/migrations/20261206000000_hardening.sql.
-- Every statement is a SELECT. Run them in the Supabase dashboard → SQL editor (or psql with a read-only role).
-- Nothing here changes data.
--
-- Why: the migration's size and push-endpoint checks are NOT VALID, so existing rows are kept as they are. But a NOT VALID
-- check still applies when an existing row is UPDATED. A row that is already over a limit can therefore never be saved
-- again from the app (sync refuses it with 23514; since the final hardening pass, only that row is refused and the rest of
-- its batch is saved, and the app shows "not synced"). These queries show whether any such rows exist today.

-- 1. Rows over the new size limits (bytes as PostgreSQL stores them, the same measure as the check)
select 'notes' as tbl, count(*) filter (where pg_column_size(data) > 131072) as over_limit, max(pg_column_size(data)) as largest from public.notes
union all select 'highlights', count(*) filter (where pg_column_size(data) > 16384), max(pg_column_size(data)) from public.highlights
union all select 'bookmarks',  count(*) filter (where pg_column_size(data) > 16384), max(pg_column_size(data)) from public.bookmarks
union all select 'studies',    count(*) filter (where pg_column_size(data) > 1500000), max(pg_column_size(data)) from public.studies
union all select 'my_plans',   count(*) filter (where pg_column_size(data) > 262144), max(pg_column_size(data)) from public.my_plans
union all select 'user_state', count(*) filter (where pg_column_size(data) > 1048576), max(pg_column_size(data)) from public.user_state;

-- 2. Which accounts own those rows (ids only, no content), so the owner can decide what to do with each
select 'notes' as tbl, user_id, id, pg_column_size(data) as bytes from public.notes where pg_column_size(data) > 131072
union all select 'studies', user_id, id, pg_column_size(data) from public.studies where pg_column_size(data) > 1500000
union all select 'user_state', user_id, name, pg_column_size(data) from public.user_state where pg_column_size(data) > 1048576
order by bytes desc limit 50;

-- 3. Push subscriptions whose endpoint is not on the allowlist (they could not be refreshed after the migration;
--    the device simply subscribes again). The table was empty on 1 Dec 2026.
select count(*) as not_allowed
from public.push_subscriptions
where not (endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|android\.googleapis\.com)/[^\s#]*$' and length(endpoint) <= 1000);

-- 4. Per-person row counts against the new row caps (the largest accounts first)
select user_id, count(*) as notes from public.notes group by user_id order by 2 desc limit 10;

-- Expected: every over_limit is 0. If one is not, decide per row before migrating (keep it read-only, ask the person to
-- split it, or raise that limit in the migration). Do not delete anything without the owner's approval.
