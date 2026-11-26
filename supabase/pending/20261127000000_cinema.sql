-- Bible Cinema production records and Scripture Audio tracks. Server only: row-level security is on with no
-- policies, and the public roles have no grants (the service role bypasses RLS). Audio itself lives in the private
-- `media` bucket under cinema/ and scripture/ (versioned paths; approved files are never overwritten).
-- Rollback: supabase/rollback/20261127000000_cinema.down.sql. Nothing existing is changed by this migration.
-- PENDING: kept in supabase/pending/ so `npm run db:migrate` cannot apply it to production by accident. On the
-- owner's approval it moves to supabase/migrations/ (same name) and is applied with `npm run db:migrate`.

-- ── episodes and their versions ──
create table public.cinema_episodes (
  id                 text primary key,                      -- "JOS-2"
  title              text not null,
  refs               text[] not null default '{}',          -- {"JOS 2:1-24"}
  status             text not null default 'draft' check (status in ('draft', 'script-approved', 'sample-approved', 'rendered', 'published')),
  current_version    int,
  published_version  int,
  updated_at         timestamptz not null default now()
);

-- every generated, reused or local asset, and exactly how it was made
create table public.cinema_assets (
  hash             text primary key,                        -- cache key: provider, model, voice, text/prompt, settings…
  episode_id       text references public.cinema_episodes (id) on delete set null,   -- null = shared library
  kind             text not null check (kind in ('line', 'group', 'narration', 'sfx', 'ambience', 'music', 'transcript', 'local')),
  target           text not null,                           -- beat id, cue id or sound id
  take             int not null default 1,
  provider         text not null,                           -- elevenlabs | local | reused | licensed
  model            text,
  voice_id         text,
  text             text,                                    -- what was sent (dialogue) …
  prompt           text,                                    -- … or the generation prompt
  settings         jsonb not null default '{}',
  pronunciation    text,                                    -- pronunciation registry version
  seed             bigint,
  refs             text[] not null default '{}',
  classification   text check (classification in ('scripture-exact', 'scripture-paraphrase', 'dramatized', 'action-stated', 'action-interpreted', 'atmosphere')),
  storage_path     text,
  format           text,
  duration_s       numeric,
  sample_rate      int,
  channels         int,
  credits_estimate numeric,
  credits_actual   numeric,                                 -- from the response header or the balance difference
  request_id       text,
  licence          text,
  status           text not null default 'ready' check (status in ('pending', 'ready', 'failed', 'retired')),
  approval         text not null default 'none' check (approval in ('none', 'approved', 'rejected')),
  created_at       timestamptz not null default now()
);
create index cinema_assets_target on public.cinema_assets (episode_id, target);

-- the take chosen for each beat or cue (a retake never deletes the old one)
create table public.cinema_takes (
  episode_id text not null references public.cinema_episodes (id) on delete cascade,
  target     text not null,
  take       int  not null default 1,
  note       text,
  at         timestamptz not null default now(),
  primary key (episode_id, target)
);

-- production jobs: per-stage state so an interrupted job resumes where it stopped
create table public.cinema_jobs (
  id          uuid primary key default gen_random_uuid(),
  episode_id  text not null references public.cinema_episodes (id) on delete cascade,
  name        text not null,                                -- "jos2-sample"
  stages      jsonb not null default '{}',                  -- {"validate":"done","dialogue":"running",…}
  budget      numeric not null default 0,                   -- approved cap (credits)
  status      text not null default 'pending' check (status in ('pending', 'running', 'done', 'failed', 'stopped')),
  log         jsonb not null default '[]',
  started_at  timestamptz,
  finished_at timestamptz
);
-- one running job per episode
create unique index cinema_jobs_one_running on public.cinema_jobs (episode_id) where status = 'running';

-- every mix: what went into it, its measurements and whether it was approved
create table public.cinema_versions (
  episode_id   text not null references public.cinema_episodes (id) on delete cascade,
  version      int  not null,
  manifest     jsonb not null,                              -- timeline: every asset hash, take, gain, time
  storage_path text,                                        -- cinema/<id>/v<n>/
  report       jsonb,                                       -- validation, loudness, true peak, transcript, costs
  credits      numeric not null default 0,
  approved_by  text,
  approved_at  timestamptz,
  published    boolean not null default false,
  created_at   timestamptz not null default now(),
  primary key (episode_id, version)
);

-- owner approvals: gate, exactly what was approved (hash), by whom and when
create table public.cinema_approvals (
  id          uuid primary key default gen_random_uuid(),
  episode_id  text not null references public.cinema_episodes (id) on delete cascade,
  gate        int  not null check (gate between 1 and 4),
  subject     text not null,                                -- script hash, sample version, final version
  scope       text not null,
  cap         numeric not null default 0,                   -- credits authorised (0 = free work only)
  by_whom     text not null,
  note        text,
  at          timestamptz not null default now()
);

-- the account-wide spending ledger: reserve before sending, then settle, release or mark uncertain
create table public.cinema_ledger (
  id          uuid primary key default gen_random_uuid(),
  period      date not null,                                -- the billing period's start (renewal date)
  job         text not null,
  episode_id  text,
  asset       text not null,
  kind        text not null,
  estimate    numeric not null check (estimate > 0),
  actual      numeric,
  status      text not null default 'reserved' check (status in ('reserved', 'charged', 'released', 'uncertain')),
  request_id  text,
  note        text,
  at          timestamptz not null default now()
);
create index cinema_ledger_period on public.cinema_ledger (period, job);

-- Reserve credits atomically (concurrent jobs queue on one lock): refuses past the job cap or the period allowance.
create function public.cinema_reserve(p_period date, p_job text, p_episode text, p_asset text, p_kind text, p_estimate numeric, p_job_cap numeric, p_period_usable numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare job_used numeric; period_used numeric; new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('cinema_ledger'));
  select coalesce(sum(case status when 'charged' then coalesce(actual, estimate) when 'released' then 0 else estimate end), 0) into job_used
    from public.cinema_ledger where job = p_job;
  select coalesce(sum(case status when 'charged' then coalesce(actual, estimate) when 'released' then 0 else estimate end), 0) into period_used
    from public.cinema_ledger where period = p_period;
  if job_used + p_estimate > p_job_cap then raise exception 'budget: job % would reach % of %', p_job, job_used + p_estimate, p_job_cap; end if;
  if period_used + p_estimate > p_period_usable then raise exception 'account: period would reach % of %', period_used + p_estimate, p_period_usable; end if;
  insert into public.cinema_ledger (period, job, episode_id, asset, kind, estimate) values (p_period, p_job, p_episode, p_asset, p_kind, p_estimate) returning id into new_id;
  return new_id;
end $$;
revoke execute on function public.cinema_reserve(date, text, text, text, text, numeric, numeric, numeric) from public, anon, authenticated;
grant execute on function public.cinema_reserve(date, text, text, text, text, numeric, numeric, numeric) to service_role;

-- ── Scripture Audio: word-for-word chapter recordings ──
create table public.scripture_tracks (
  book          text not null,
  ch            int  not null,
  translation   text not null default 'WEB',
  version       int  not null,
  narrator      text not null,                              -- registry id, e.g. narrator:george
  voice_id      text not null,
  duration_s    numeric,
  storage_path  text not null,                              -- scripture/WEB/DAN-3/v2/
  timings       text,                                       -- path of the verse timings
  report        jsonb,
  published     boolean not null default false,
  created_at    timestamptz not null default now(),
  primary key (book, ch, translation, version)
);

-- ── server only ──
do $$
declare t text;
begin
  foreach t in array array['cinema_episodes', 'cinema_assets', 'cinema_takes', 'cinema_jobs', 'cinema_versions', 'cinema_approvals', 'cinema_ledger', 'scripture_tracks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
