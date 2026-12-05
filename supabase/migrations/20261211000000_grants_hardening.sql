-- Grants hardening (post-launch audit F20). Defense in depth: no behaviour the app relies on changes.
-- Supabase gives the API roles every privilege on new tables in public by default. Row-level security already decides
-- which rows anyone can read or change, but:
--   - TRUNCATE is not covered by row-level security, and TRIGGER / REFERENCES are never used by the app;
--   - the signed-out role (anon) has no policy on the user tables, so its write privileges there can never be used.
-- The public API (PostgREST) can't send TRUNCATE, so nothing was reachable; this removes the privileges outright.

-- 1. TRUNCATE, TRIGGER and REFERENCES: from every relation in public, for both API roles
do $$
declare r record;
begin
  for r in select c.oid::regclass as rel from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f') loop
    execute format('revoke truncate, trigger, references on %s from anon, authenticated', r.rel);
  end loop;
end $$;

-- 2. signed-out visitors: no policy lets anon write these, so the privilege only widens the surface
revoke insert, update, delete on public.bookmarks, public.events, public.highlights, public.my_plans, public.notes,
  public.plans, public.profiles, public.studies, public.usage_daily, public.user_state from anon;

-- 3. server-only records (spending guard bookkeeping): read and written with the secret key only
revoke all on public.server_records from anon, authenticated;

-- 4. an aggregate view can't be written to; say so in the grants too
revoke insert, update, delete on public.usage_by_day from anon, authenticated;

-- 5. tables that later migrations create (they run as postgres) no longer get these by default
alter default privileges for role postgres in schema public revoke truncate, trigger, references on tables from anon, authenticated;
