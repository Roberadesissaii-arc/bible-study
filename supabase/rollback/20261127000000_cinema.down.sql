-- Rollback for 20261127000000_cinema.sql: removes only what that migration added. No existing table is touched.
-- Run BEFORE removing the migration record:  delete from app_private.migrations where name = '20261127000000_cinema.sql';
-- Storage is not part of the database: objects under media/cinema/ and media/scripture/ stay until removed on purpose
-- (list them first; approved audio is never deleted without the owner's yes).
drop function if exists public.cinema_reserve(date, text, text, text, text, numeric, numeric, numeric);
drop table if exists public.cinema_ledger;
drop table if exists public.cinema_approvals;
drop table if exists public.cinema_versions;
drop table if exists public.cinema_jobs;
drop table if exists public.cinema_takes;
drop table if exists public.cinema_assets;
drop table if exists public.cinema_episodes;
drop table if exists public.scripture_tracks;
