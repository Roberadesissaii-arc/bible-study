-- Bible Study — the database.
-- Each person (a guest, or signed in with Google) owns their rows; row-level security enforces it in the database.
-- The server (using the service role, which bypasses RLS) writes usage counts and its own records, and stores made
-- audio and pictures in the private `media` bucket.

-- ── people ──
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen    timestamptz not null default now(),
  is_guest     boolean not null default true,
  display_name text
);
comment on table public.profiles is 'One row per person (guest or Google account).';

-- a profile is made for every new account
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, is_guest, display_name)
  values (new.id, coalesce(new.is_anonymous, true), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── what each person saves: one row per item, the item itself as JSON (the app's own shape) ──
-- `updated_at` is the app's change time in milliseconds; when two devices disagree, the newer row wins.
create table public.notes      (user_id uuid not null default auth.uid() references auth.users (id) on delete cascade, id text not null check (char_length(id) <= 128), data jsonb not null, updated_at bigint not null default 0, created_at timestamptz not null default now(), primary key (user_id, id));
create table public.highlights (like public.notes including all);
create table public.bookmarks  (like public.notes including all);
create table public.studies    (like public.notes including all);
create table public.my_plans   (like public.notes including all);
alter table public.highlights add foreign key (user_id) references auth.users (id) on delete cascade;
alter table public.bookmarks  add foreign key (user_id) references auth.users (id) on delete cascade;
alter table public.studies    add foreign key (user_id) references auth.users (id) on delete cascade;
alter table public.my_plans   add foreign key (user_id) references auth.users (id) on delete cascade;
comment on table public.notes is 'Notes written in the Reader, plans and Notes & Saves.';
comment on table public.highlights is 'Highlighted verses.';
comment on table public.bookmarks is 'Saved verses (bookmarks).';
comment on table public.studies is 'Study Studio canvases: cards and connections.';
comment on table public.my_plans is 'Study plans the Study Guide wrote for the person.';

-- small per-person documents: preferences, reading position, plan progress, practice, which study is open
create table public.user_state (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name    text not null check (name in ('prefs', 'reading', 'plans', 'practice', 'studio')),
  data    jsonb not null,
  at      bigint not null default 0,
  primary key (user_id, name)
);

-- ── usage ──
-- each person's daily use of the paid services (written only by the server, through increment_usage)
create table public.usage_daily (
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  guide       integer not null default 0,
  voice_chars integer not null default 0,
  pictures    integer not null default 0,
  primary key (user_id, day)
);
-- what people do in the app (page views and named actions; never the content of notes or questions)
create table public.events (
  id      bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  name    text not null check (char_length(name) <= 64),
  page    text check (char_length(page) <= 200),
  props   jsonb not null default '{}'::jsonb check (pg_column_size(props) < 2000),
  at      timestamptz not null default now()
);
create index events_at_idx on public.events (at desc);
create index events_name_at_idx on public.events (name, at desc);
-- the server's own small records (daily provider counters)
create table public.server_records (key text primary key, value jsonb not null, at timestamptz not null default now());

-- adds to a person's usage for a day and returns the new totals (server only)
create function public.increment_usage(p_user uuid, p_day date, p_field text, p_amount integer)
returns public.usage_daily language plpgsql security definer set search_path = '' as $$
declare row public.usage_daily;
begin
  if p_field not in ('guide', 'voice_chars', 'pictures') then raise exception 'unknown usage field %', p_field; end if;
  insert into public.usage_daily (user_id, day) values (p_user, p_day) on conflict do nothing;
  execute format('update public.usage_daily set %I = %I + $1 where user_id = $2 and day = $3 returning *', p_field, p_field)
    into row using p_amount, p_user, p_day;
  return row;
end $$;
revoke execute on function public.increment_usage(uuid, date, text, integer) from public, anon, authenticated;
grant execute on function public.increment_usage(uuid, date, text, integer) to service_role;

-- a quick view of usage across everyone, per day (for the owner, in the dashboard)
create view public.usage_by_day with (security_invoker = true) as
  select day, count(*) as people, sum(guide) as guide_messages, sum(voice_chars) as voice_characters, sum(pictures) as pictures
  from public.usage_daily group by day order by day desc;

-- ── row-level security ──
alter table public.profiles       enable row level security;
alter table public.notes          enable row level security;
alter table public.highlights     enable row level security;
alter table public.bookmarks      enable row level security;
alter table public.studies        enable row level security;
alter table public.my_plans       enable row level security;
alter table public.user_state     enable row level security;
alter table public.usage_daily    enable row level security;
alter table public.events         enable row level security;
alter table public.server_records enable row level security;

create policy "read own profile"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

do $$
declare t text;
begin
  foreach t in array array['notes', 'highlights', 'bookmarks', 'studies', 'my_plans', 'user_state'] loop
    execute format('create policy "own rows: read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: add" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: change" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: remove" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

create policy "read own usage"  on public.usage_daily for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own events"  on public.events for insert to authenticated with check ((select auth.uid()) = user_id);
-- server_records: no policies — only the server (service role) can touch it

-- ── live updates to other devices ──
alter publication supabase_realtime add table public.notes, public.highlights, public.bookmarks, public.studies, public.my_plans, public.user_state;

-- ── made audio and pictures: a private bucket the server reads and writes ──
insert into storage.buckets (id, name, public) values ('media', 'media', false) on conflict (id) do nothing;
