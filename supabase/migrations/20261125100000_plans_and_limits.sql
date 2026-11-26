-- Plans and limits: what each kind of account may use, kept in the database so the owner can change it any time.
-- The AI guide, voices and pictures need an account (guests get zero). Daily totals are counted in usage_daily
-- (by the server); per-minute bursts are counted in Redis (Upstash) by the server, using the limits here.

create table public.plans (
  id                 text primary key,
  name               text not null,
  guide_daily        integer not null,  -- Study Guide messages (model turns) a day
  voice_chars_daily  integer not null,  -- characters of narration a day (~1,000 ≈ 1 minute)
  pictures_daily     integer not null,  -- painted pictures a day
  guide_per_minute   integer not null,  -- bursts, counted in Redis
  voice_per_minute   integer not null,
  pictures_per_minute integer not null,
  sort               integer not null default 0
);
comment on table public.plans is 'What each kind of account may use. Change the numbers here to change everyone on that plan.';

insert into public.plans (id, name, guide_daily, voice_chars_daily, pictures_daily, guide_per_minute, voice_per_minute, pictures_per_minute, sort) values
  ('guest', 'Guest',    0,     0,      0,   0,  0,  0, 0),
  ('free',  'Free',     30,    8000,   3,   8,  5,  2, 1),
  ('plus',  'Plus',     200,   40000,  20,  20, 12, 4, 2),
  ('admin', 'Admin',    2000,  250000, 100, 60, 30, 10, 3);

-- each account's plan and role (new accounts are on Free; guests are treated as Guest whatever this says)
alter table public.profiles add column plan text not null default 'free' references public.plans (id);
alter table public.profiles add column role text not null default 'user' check (role in ('user', 'admin'));
alter table public.profiles add column email text;

-- people may update only harmless columns of their own profile (never their plan or role)
revoke update on public.profiles from authenticated;
grant update (last_seen, is_guest, display_name) on public.profiles to authenticated;

-- keep the profile's email and guest flag in step with the account (sign-up, email confirmation, upgrade)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, is_guest, display_name, email)
  values (new.id, coalesce(new.is_anonymous, true), new.raw_user_meta_data ->> 'full_name', new.email)
  on conflict (id) do update set is_guest = excluded.is_guest, email = excluded.email;
  return new;
end $$;
create or replace function public.handle_user_updated() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email, is_guest = coalesce(new.is_anonymous, false) where id = new.id;
  return new;
end $$;
create trigger on_auth_user_updated after update of email, is_anonymous on auth.users for each row execute function public.handle_user_updated();
update public.profiles p set email = u.email, is_guest = coalesce(u.is_anonymous, false) from auth.users u where u.id = p.id;

alter table public.plans enable row level security;
create policy "anyone signed in can read the plans" on public.plans for select to authenticated using (true);

-- ── for the app: my plan, my limits and what I've used today ──
create function public.my_usage() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'plan', pl.id, 'plan_name', pl.name, 'role', p.role, 'guest', coalesce(u.is_anonymous, true),
    'limits', json_build_object('guide', pl.guide_daily, 'voice_chars', pl.voice_chars_daily, 'pictures', pl.pictures_daily),
    'used', json_build_object('guide', coalesce(d.guide, 0), 'voice_chars', coalesce(d.voice_chars, 0), 'pictures', coalesce(d.pictures, 0)))
  from auth.users u
  join public.profiles p on p.id = u.id
  join public.plans pl on pl.id = case when coalesce(u.is_anonymous, true) then 'guest' else p.plan end
  left join public.usage_daily d on d.user_id = u.id and d.day = (now() at time zone 'utc')::date
  where u.id = auth.uid()
$$;
grant execute on function public.my_usage() to authenticated;

-- ── for the server: a person's limits (guests always get the Guest plan) ──
create function public.limits_for(p_user uuid) returns public.plans
language sql stable security definer set search_path = '' as $$
  select pl.* from auth.users u
  join public.profiles p on p.id = u.id
  join public.plans pl on pl.id = case when coalesce(u.is_anonymous, true) then 'guest' else p.plan end
  where u.id = p_user
$$;
revoke execute on function public.limits_for(uuid) from public, anon, authenticated;
grant execute on function public.limits_for(uuid) to service_role;

-- ── for the owner (role = admin): usage and plans ──
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;
grant execute on function public.is_admin() to authenticated;

-- every account with its plan and its use over the last `p_days` days
create function public.admin_people(p_days integer default 7) returns table (
  id uuid, email text, plan text, role text, guest boolean, created_at timestamptz, last_seen timestamptz,
  guide bigint, voice_chars bigint, pictures bigint, items bigint
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select p.id, coalesce(p.email, u.email)::text, p.plan, p.role, coalesce(u.is_anonymous, true), p.created_at, p.last_seen,
      coalesce(sum(d.guide), 0)::bigint, coalesce(sum(d.voice_chars), 0)::bigint, coalesce(sum(d.pictures), 0)::bigint,
      ((select count(*) from public.notes n where n.user_id = p.id) + (select count(*) from public.highlights h where h.user_id = p.id)
       + (select count(*) from public.bookmarks b where b.user_id = p.id) + (select count(*) from public.studies s where s.user_id = p.id))::bigint
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.usage_daily d on d.user_id = p.id and d.day > (now() at time zone 'utc')::date - p_days
    group by p.id, u.email, u.is_anonymous
    order by p.last_seen desc
    limit 500;
end $$;
grant execute on function public.admin_people(integer) to authenticated;

-- totals per day for the last `p_days` days, and the most used parts of the app
create function public.admin_totals(p_days integer default 14) returns json
language plpgsql stable security definer set search_path = '' as $$
declare r json;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select json_build_object(
    'days', (select coalesce(json_agg(x order by x.day desc), '[]'::json) from (
        select day, count(*) as people, sum(guide) as guide, sum(voice_chars) as voice_chars, sum(pictures) as pictures
        from public.usage_daily where day > (now() at time zone 'utc')::date - p_days group by day) x),
    'accounts', (select count(*) from public.profiles p join auth.users u on u.id = p.id where not coalesce(u.is_anonymous, true)),
    'guests', (select count(*) from auth.users where coalesce(is_anonymous, true)),
    'events', (select coalesce(json_agg(e), '[]'::json) from (
        select name, count(*) as n from public.events where at > now() - make_interval(days => p_days) group by name order by n desc limit 12) e),
    'pages', (select coalesce(json_agg(e), '[]'::json) from (
        select page, count(*) as n from public.events where name = 'page_view' and at > now() - make_interval(days => p_days) group by page order by n desc limit 12) e)
  ) into r;
  return r;
end $$;
grant execute on function public.admin_totals(integer) to authenticated;

-- set someone's plan (admins only)
create function public.admin_set_plan(p_user uuid, p_plan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  update public.profiles set plan = p_plan where id = p_user;
end $$;
grant execute on function public.admin_set_plan(uuid, text) to authenticated;

-- change a plan's limits (admins only)
create function public.admin_update_plan(p_plan text, p_guide integer, p_voice integer, p_pictures integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  update public.plans set guide_daily = greatest(p_guide, 0), voice_chars_daily = greatest(p_voice, 0), pictures_daily = greatest(p_pictures, 0) where id = p_plan;
end $$;
grant execute on function public.admin_update_plan(text, integer, integer, integer) to authenticated;
