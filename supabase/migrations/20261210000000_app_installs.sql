-- How many devices have added the app to their home screen (installed it as an app), for the owner's System check
-- (owner, 5 Dec 2026). The app records a device when it opens as an installed app (display-mode standalone, or
-- navigator.standalone on iPhone) and when the browser reports an install (the `appinstalled` event), at most once a
-- day per device (src/lib/installs.ts).
--   1. public.app_installs: one row per device (a random id the device keeps), with its account, platform, when it was
--      first and last seen as an installed app, and on how many days it was opened that way.
--   2. record_app_install: signed-in people and guests only; at most 10 devices per account; a device used by another
--      account is taken over (as with push subscriptions). Nobody reads or writes the table directly.
--   3. admin_app_installs: the totals, for admins only (public.is_admin()).
-- Rollback: supabase/rollback/20261210000000_app_installs.down.sql

create table public.app_installs (
  device_id  uuid primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android', 'desktop', 'other')),
  source     text not null check (source in ('launch', 'prompt')),
  first_at   timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  days       integer not null default 1 check (days >= 0)
);
create index app_installs_user_idx on public.app_installs (user_id);
alter table public.app_installs enable row level security;
revoke all on public.app_installs from public, anon, authenticated;

create function public.record_app_install(p_device uuid, p_platform text, p_source text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if p_device is null then raise exception 'bad_device'; end if;
  if p_platform is null or p_platform not in ('ios', 'android', 'desktop', 'other') then raise exception 'bad_platform'; end if;
  if p_source is null or p_source not in ('launch', 'prompt') then raise exception 'bad_source'; end if;
  if not exists (select 1 from public.app_installs where device_id = p_device and user_id = me)
     and (select count(*) from public.app_installs where user_id = me) >= 10 then
    raise exception 'too_many_devices';
  end if;
  insert into public.app_installs as a (device_id, user_id, platform, source) values (p_device, me, p_platform, p_source)
  on conflict (device_id) do update set
    user_id  = me,
    platform = excluded.platform,
    -- an install seen first through the browser's prompt stays a 'prompt' install when it is later opened
    source   = case when a.source = 'prompt' then 'prompt' else excluded.source end,
    days     = a.days + case when a.last_at < now() - interval '20 hours' then 1 else 0 end,
    last_at  = now();
end $$;
revoke execute on function public.record_app_install(uuid, text, text) from public, anon;
grant execute on function public.record_app_install(uuid, text, text) to authenticated;

create function public.admin_app_installs() returns json
language plpgsql stable security definer set search_path = '' as $$
declare r json;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select json_build_object(
    'devices',  (select count(*) from public.app_installs),
    'people',   (select count(distinct user_id) from public.app_installs),
    'new_7d',   (select count(*) from public.app_installs where first_at > now() - interval '7 days'),
    'active_7d',(select count(*) from public.app_installs where last_at > now() - interval '7 days'),
    'platforms',(select coalesce(json_object_agg(platform, n), '{}'::json) from (
        select platform, count(*) as n from public.app_installs group by platform) p),
    'latest',   (select max(first_at) from public.app_installs)
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_app_installs() from public, anon;
grant execute on function public.admin_app_installs() to authenticated;
