-- undoes supabase/migrations/20261209000000_teaching_views.sql: removes the teaching view counts (and the counts themselves)
drop function if exists public.record_teaching_view(text);
drop table if exists public.teaching_view_guest_days;
drop table if exists public.teaching_viewers;
drop table if exists public.teaching_views;
drop table if exists public.published_teachings;
