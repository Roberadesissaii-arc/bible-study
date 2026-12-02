-- Study-plan view counts: only published plans, never personal ones (follows 20261205000000_plan_views.sql, which is
-- already applied to production, and 20261206000000_hardening.sql).
--
-- Why: plans made by the Study Guide are personal and have ids built from their title ("my-<title>-<time>"). The first
-- version counted any well-formed id in a table everyone may read, signed in or not, so opening a personal plan would
-- have published its title, and anyone could create counts for made-up ids.
--
-- What this does, all in the database (the client also stops sending personal plans):
--   1. public.published_plans: the catalogue of the app's built-in plans. Only these can have a public count.
--      tests/plan-views-published.test.ts fails when a plan is added to src/content/plans.ts without being listed here
--      (add it with a new migration: insert into public.published_plans (plan_id) values ('<id>');).
--   2. record_plan_view refuses personal ids ("private_plan") and anything not in the catalogue ("unknown_plan").
--   3. Reading: anyone may read the counts of published plans only. Rows recorded earlier for any other id (personal or
--      made up) are NOT deleted, but no visitor or signed-in user can read them any more. To review them, as the owner:
--        select plan_id, views from public.plan_views where plan_id not in (select plan_id from public.published_plans);
--   4. Inflation: one count per person per plan (as before). Anonymous guests add at most GUEST_DAILY_CAP counts per plan
--      per day, however many guest accounts are made; signed-in accounts always count. The guest is still remembered as
--      a viewer, so they are never counted twice.
--   5. A personal id can no longer be written into plan_views at all (check constraint, NOT VALID so old rows are kept).
-- Rollback: supabase/rollback/20261207000000_plan_views_private.down.sql

-- 1. the catalogue
create table public.published_plans (
  plan_id  text primary key check (plan_id ~ '^[a-z0-9][a-z0-9-]{0,78}$' and plan_id !~ '^my-'),
  added_at timestamptz not null default now()
);
alter table public.published_plans enable row level security;
revoke all on public.published_plans from public, anon, authenticated;
grant select on public.published_plans to anon, authenticated;
create policy "anyone can read the published plan list" on public.published_plans for select to anon, authenticated using (true);

-- the app's 35 built-in plans (src/content/plans.ts, PLANS), checked by tests/plan-views-published.test.ts
insert into public.published_plans (plan_id) values
  ('mark-intro'), ('hebrews-11'), ('psalms-prayer'), ('sermon-mount'), ('abraham'), ('acts-begins'), ('john-signs'),
  ('creation-fall'), ('joseph'), ('exodus'), ('david'), ('ruth'), ('jonah'), ('daniel-babylon'), ('proverbs'),
  ('servant-songs'), ('parables'), ('passion-week'), ('romans-road'), ('philippians'), ('james'), ('first-john'),
  ('prayers'), ('revelation-hope'), ('plagues'), ('hannah-samuel'), ('gideon'), ('elijah-elisha'), ('jacob-esau'),
  ('women-faith'), ('the-twelve'), ('prophets-visions'), ('lost-found'), ('davids-house'), ('job-whirlwind')
on conflict (plan_id) do nothing;

-- 3. reading: published plans only (older rows for anything else stay stored but hidden)
drop policy if exists "anyone can read plan view counts" on public.plan_views;
create policy "anyone can read published plan view counts" on public.plan_views for select to anon, authenticated
  using (exists (select 1 from public.published_plans p where p.plan_id = plan_views.plan_id));

-- 5. no new personal ids in the public table, whoever writes
alter table public.plan_views add constraint plan_views_not_personal check (plan_id !~ '^my-') not valid;

-- 4. how many guest counts each plan has had today (nobody reads or writes it directly)
create table public.plan_view_guest_days (
  plan_id text not null references public.published_plans (plan_id) on delete cascade,
  day     date not null default current_date,
  counted integer not null default 0 check (counted >= 0),
  primary key (plan_id, day)
);
alter table public.plan_view_guest_days enable row level security;
revoke all on public.plan_view_guest_days from public, anon, authenticated;

-- 2. recording
create or replace function public.record_plan_view(p_plan text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  guest boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  guest_daily_cap constant integer := 200;  -- most anonymous guest counts one plan can gain in a day
  counts boolean := true;
  n integer;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if p_plan is null or p_plan !~ '^[a-z0-9][a-z0-9-]{0,78}$' then raise exception 'bad_plan'; end if;
  if p_plan like 'my-%' then raise exception 'private_plan'; end if;
  if not exists (select 1 from public.published_plans where plan_id = p_plan) then raise exception 'unknown_plan'; end if;

  insert into public.plan_views (plan_id) values (p_plan) on conflict (plan_id) do nothing;
  insert into public.plan_viewers (plan_id, user_id) values (p_plan, me) on conflict do nothing;
  if found then
    if guest then
      insert into public.plan_view_guest_days (plan_id) values (p_plan) on conflict (plan_id, day) do nothing;
      update public.plan_view_guest_days set counted = counted + 1
        where plan_id = p_plan and day = current_date and counted < guest_daily_cap;
      counts := found;
    end if;
    if counts then
      update public.plan_views set views = views + 1 where plan_id = p_plan;
    end if;
  end if;
  select views into n from public.plan_views where plan_id = p_plan;
  return n;
end $$;

revoke all on function public.record_plan_view(text) from public, anon;
grant execute on function public.record_plan_view(text) to authenticated;
