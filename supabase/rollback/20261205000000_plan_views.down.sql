-- undoes supabase/migrations/20261205000000_plan_views.sql
drop function if exists public.record_plan_view(text);
drop table if exists public.plan_viewers;
drop table if exists public.plan_views;
