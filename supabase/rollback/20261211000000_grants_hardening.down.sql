-- undoes supabase/migrations/20261211000000_grants_hardening.sql: gives back exactly the grants production had on
-- 5 Dec 2026 (read-only check of has_table_privilege for anon and authenticated). Changes no rows.
grant truncate, trigger, references on public.bookmarks, public.events, public.highlights, public.my_plans, public.notes,
  public.plans, public.profiles, public.server_records, public.studies, public.usage_by_day, public.usage_daily,
  public.user_state to anon, authenticated;
grant insert, update, delete on public.bookmarks, public.events, public.highlights, public.my_plans, public.notes,
  public.plans, public.profiles, public.studies, public.usage_daily, public.user_state to anon;
grant all on public.server_records to anon, authenticated;
grant insert, update, delete on public.usage_by_day to anon, authenticated;
alter default privileges for role postgres in schema public grant truncate, trigger, references on tables to anon, authenticated;
