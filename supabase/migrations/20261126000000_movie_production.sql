-- Audio movie production records (scripts/movie-make.ts). Only the server's secret key can read or write these:
-- row-level security is on with no policies, and the public roles have no grants.
--   movie_assets    every generated piece (line, conversation group, sound, atmosphere, music theme, transcript):
--                   what made it (model, voices, settings, text/prompt), where its original master is stored,
--                   its timestamps, request id and actual credit cost
--   movie_takes     which take of a line or conversation group is selected (a retake keeps the old one)
--   movie_jobs      each production run: budget, actual spend, status and log; one running job per movie at a time
--   movie_versions  every mix: manifest of assets and timings, stems, reports, cost, and whether it is approved

create table public.movie_assets (
  hash          text primary key,
  movie_id      text,
  kind          text not null check (kind in ('line', 'group', 'sfx', 'ambience', 'music', 'transcript')),
  target        text not null,                -- beat, group, sound or theme id
  take          int  not null default 1,
  model_id      text,
  voice_ids     text[] not null default '{}',
  params        jsonb not null default '{}',  -- settings, prompt, durations, format…
  text          text,                         -- what was sent (dialogue), or the prompt
  storage_path  text,                         -- original master in the media bucket
  format        text,
  duration_s    numeric,
  timestamps    jsonb,                        -- per-speaker segments for conversation groups
  request_id    text,
  credits       numeric not null default 0,   -- actual cost (from the response, or measured rate × seconds)
  status        text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  error         text,
  job_id        uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index movie_assets_target on public.movie_assets (movie_id, target);

create table public.movie_takes (
  movie_id  text not null,
  target    text not null,
  take      int  not null default 1,
  note      text,
  at        timestamptz not null default now(),
  primary key (movie_id, target)
);

create table public.movie_jobs (
  id           uuid primary key default gen_random_uuid(),
  movie_id     text not null,
  scope        text not null,
  budget       numeric not null,
  spent        numeric not null default 0,
  status       text not null default 'running' check (status in ('running', 'done', 'stopped', 'failed')),
  log          jsonb not null default '[]',
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
-- duplicate-run protection: one running production job per movie
create unique index movie_jobs_one_running on public.movie_jobs (movie_id) where status = 'running';

create table public.movie_versions (
  movie_id    text not null,
  version     int  not null,
  scope       text not null,                  -- 'test:<scene>' or 'full'
  manifest    jsonb not null,                 -- every asset used, its take, placement, pan and level
  files       jsonb not null,                 -- storage paths: mix, dialogue-only, stems, comparison
  report      jsonb not null default '{}',    -- transcript check, loudness, warnings
  credits     numeric not null default 0,     -- spent by the job that made this version
  approved    boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (movie_id, version)
);

alter table public.movie_assets enable row level security;
alter table public.movie_takes enable row level security;
alter table public.movie_jobs enable row level security;
alter table public.movie_versions enable row level security;
revoke all on public.movie_assets, public.movie_takes, public.movie_jobs, public.movie_versions from anon, authenticated;
