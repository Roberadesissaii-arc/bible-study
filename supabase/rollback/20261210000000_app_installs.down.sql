-- undoes supabase/migrations/20261210000000_app_installs.sql: removes the home-screen install counts (and the rows)
drop function if exists public.admin_app_installs();
drop function if exists public.record_app_install(uuid, text, text);
drop table if exists public.app_installs;
