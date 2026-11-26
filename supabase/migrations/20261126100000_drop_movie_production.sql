-- The audio-movie experiment was removed (the narrated chapters replace it): drop its production tables.
drop table if exists public.movie_versions;
drop table if exists public.movie_jobs;
drop table if exists public.movie_takes;
drop table if exists public.movie_assets;
