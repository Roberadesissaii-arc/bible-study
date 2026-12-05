-- How many distinct people have played each teaching (guests and signed-in accounts), shown with an eye on its card
-- (owner, 5 Dec 2026). Built like the study-plan counts (20261205000000_plan_views.sql with
-- 20261207000000_plan_views_private.sql), in their final form:
--   1. public.published_teachings: the app's teachings (src/content/teachings.ts). Only these can have a count;
--      tests/teaching-views-published.test.ts fails when a teaching is added without being listed here (add it with a new
--      migration: insert into public.published_teachings (teaching_id) values ('<id>');).
--   2. record_teaching_view counts each person once per teaching; signed-out visitors can't record, unknown ids are refused.
--   3. Anyone may read the counts of published teachings; who listened is never readable.
--   4. Anonymous guests add at most 200 counts per teaching per day, however many guest accounts are made; signed-in
--      accounts always count.
-- Rollback: supabase/rollback/20261209000000_teaching_views.down.sql

create table public.published_teachings (
  teaching_id text primary key check (teaching_id ~ '^[a-z0-9][a-z0-9-]{0,78}$'),
  added_at    timestamptz not null default now()
);
alter table public.published_teachings enable row level security;
revoke all on public.published_teachings from public, anon, authenticated;
grant select on public.published_teachings to anon, authenticated;
create policy "anyone can read the published teaching list" on public.published_teachings for select to anon, authenticated using (true);

-- every teaching in src/content/teachings.ts (held ones included, so releasing them needs no migration)
insert into public.published_teachings (teaching_id) values
  ('do-not-be-afraid'), ('sure-of-what-we-cannot-see'), ('the-lord-is-my-shepherd'), ('while-he-was-still-far-off'),
  ('jesus-wept'), ('the-kingdom-that-will-never-fall'), ('sin-at-the-door'), ('do-not-awaken-love'),
  ('the-sword-before-the-battle'), ('hidden-in-my-heart'), ('the-pleasure-and-the-price'), ('while-it-is-still-day'),
  ('chasing-the-wind'), ('what-pleases-the-lord')
on conflict (teaching_id) do nothing;

create table public.teaching_views (
  teaching_id text primary key references public.published_teachings (teaching_id) on delete cascade,
  views       integer not null default 0 check (views >= 0)
);
create table public.teaching_viewers (
  teaching_id text not null references public.teaching_views (teaching_id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  seen_at     timestamptz not null default now(),
  primary key (teaching_id, user_id)
);
create table public.teaching_view_guest_days (
  teaching_id text not null references public.published_teachings (teaching_id) on delete cascade,
  day         date not null default current_date,
  counted     integer not null default 0 check (counted >= 0),
  primary key (teaching_id, day)
);

alter table public.teaching_views enable row level security;
alter table public.teaching_viewers enable row level security;
alter table public.teaching_view_guest_days enable row level security;
revoke all on public.teaching_views, public.teaching_viewers, public.teaching_view_guest_days from public, anon, authenticated;
grant select on public.teaching_views to anon, authenticated;
create policy "anyone can read teaching view counts" on public.teaching_views for select to anon, authenticated using (true);

create function public.record_teaching_view(p_teaching text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  guest boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  guest_daily_cap constant integer := 200;  -- most anonymous guest counts one teaching can gain in a day
  counts boolean := true;
  n integer;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if p_teaching is null or p_teaching !~ '^[a-z0-9][a-z0-9-]{0,78}$' then raise exception 'bad_teaching'; end if;
  if not exists (select 1 from public.published_teachings where teaching_id = p_teaching) then raise exception 'unknown_teaching'; end if;

  insert into public.teaching_views (teaching_id) values (p_teaching) on conflict (teaching_id) do nothing;
  insert into public.teaching_viewers (teaching_id, user_id) values (p_teaching, me) on conflict do nothing;
  if found then
    if guest then
      insert into public.teaching_view_guest_days (teaching_id) values (p_teaching) on conflict (teaching_id, day) do nothing;
      update public.teaching_view_guest_days set counted = counted + 1
        where teaching_id = p_teaching and day = current_date and counted < guest_daily_cap;
      counts := found;
    end if;
    if counts then
      update public.teaching_views set views = views + 1 where teaching_id = p_teaching;
    end if;
  end if;
  select views into n from public.teaching_views where teaching_id = p_teaching;
  return n;
end $$;

revoke all on function public.record_teaching_view(text) from public, anon;
grant execute on function public.record_teaching_view(text) to authenticated;
