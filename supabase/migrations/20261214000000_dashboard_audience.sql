-- Browser observations are private. The random id is shared with install tracking.
create table public.dashboard_browsers (
  user_id uuid not null references auth.users on delete cascade,
  browser_id uuid not null,
  platform text not null check (platform in ('ios', 'android', 'desktop', 'other')),
  last_at timestamptz not null default now(),
  primary key (user_id, browser_id)
);
create index dashboard_browsers_browser on public.dashboard_browsers (browser_id);
alter table public.dashboard_browsers enable row level security;
revoke all on public.dashboard_browsers from public, anon, authenticated;

create function public.record_dashboard_browser(p_browser uuid, p_platform text)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  if p_browser is null or p_platform is null or p_platform not in ('ios', 'android', 'desktop', 'other') then
    raise exception 'invalid_browser' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text, 17));
  if not exists (select 1 from public.dashboard_browsers where user_id = me and browser_id = p_browser)
    and (select count(*) from public.dashboard_browsers where user_id = me) >= 20 then
    delete from public.dashboard_browsers where user_id = me and browser_id = (
      select browser_id from public.dashboard_browsers where user_id = me order by last_at, browser_id limit 1
    );
  end if;
  insert into public.dashboard_browsers as b (user_id, browser_id, platform) values (me, p_browser, p_platform)
  on conflict (user_id, browser_id) do update set platform = excluded.platform, last_at = now()
    where b.last_at < now() - interval '15 minutes' or b.platform <> excluded.platform;
end $$;

create function public.admin_weekly_people()
returns table (
  id uuid, email text, display_name text, plan text, role text, guest boolean, last_seen timestamptz,
  guide bigint, voice_chars bigint, pictures bigint, items bigint, platform text, installed boolean, push_updates boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return query
    with active as (
      select p.id, coalesce(p.email, u.email)::text as email, p.display_name, p.plan, p.role,
        coalesce(u.is_anonymous, true) as guest, greatest(p.last_seen, b.last_at) as seen, b.browser_id, b.platform
      from public.profiles p join auth.users u on u.id = p.id
      left join lateral (
        select d.browser_id, d.platform, d.last_at
        from public.dashboard_browsers d where d.user_id = p.id order by d.last_at desc, d.browser_id limit 1
      ) b on true
      where greatest(p.last_seen, b.last_at) >= now() - interval '7 days'
    ), grouped as (
      select a.*, row_number() over (
        partition by a.guest, case when a.guest then coalesce(a.browser_id, a.id) else a.id end
        order by a.seen desc, a.id
      ) as pick
      from active a
      where not a.guest or not exists (
        select 1 from public.dashboard_browsers b join public.profiles p on p.id = b.user_id
        where b.browser_id = a.browser_id and p.role = 'admin'
      )
    ), recent as (
      select * from grouped where pick = 1 order by seen desc, grouped.id limit 500
    )
    select r.id, r.email, r.display_name, r.plan, r.role, r.guest, r.seen,
      coalesce(use.guide, 0)::bigint, coalesce(use.voice_chars, 0)::bigint, coalesce(use.pictures, 0)::bigint,
      (select count(*) from public.notes n where n.user_id = r.id) +
      (select count(*) from public.highlights h where h.user_id = r.id) +
      (select count(*) from public.bookmarks b where b.user_id = r.id) +
      (select count(*) from public.studies s where s.user_id = r.id),
      r.platform,
      exists (select 1 from public.app_installs i where i.user_id = r.id),
      exists (select 1 from public.push_subscriptions s where s.user_id = r.id and s.topics @> array['updates']::text[])
    from recent r
    left join lateral (
      select sum(d.guide) as guide, sum(d.voice_chars) as voice_chars, sum(d.pictures) as pictures
      from public.usage_daily d where d.user_id = r.id and d.day > (now() at time zone 'utc')::date - 7
    ) use on true
    order by r.seen desc, r.id;
end $$;

create table public.dashboard_messages (
  id uuid primary key,
  sender_id uuid references auth.users on delete set null,
  recipient_id uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 240),
  created_at timestamptz not null default now(),
  dismissed_at timestamptz
);
create index dashboard_messages_recipient on public.dashboard_messages (recipient_id, created_at);
create index dashboard_messages_sender on public.dashboard_messages (sender_id, created_at);
alter table public.dashboard_messages enable row level security;
revoke all on public.dashboard_messages from public, anon, authenticated;

create function public.send_dashboard_message(p_id uuid, p_user uuid, p_body text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_user is null or p_user = me or p_id is null or p_body is null or char_length(btrim(p_body)) not between 1 and 240 then
    raise exception 'invalid_message' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text, 18));
  if exists (select 1 from public.dashboard_messages where id = p_id and sender_id = me and recipient_id = p_user) then
    return false;
  end if;
  if (select count(*) from public.dashboard_messages where sender_id = me and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'message_rate_limit';
  end if;
  if exists (select 1 from public.dashboard_messages where sender_id = me and recipient_id = p_user and created_at > now() - interval '1 minute') then
    raise exception 'message_rate_limit';
  end if;
  insert into public.dashboard_messages (id, sender_id, recipient_id, body) values (p_id, me, p_user, btrim(p_body));
  return true;
end $$;

create function public.my_dashboard_messages()
returns table (id uuid, body text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.body from public.dashboard_messages m
  where m.recipient_id = auth.uid() and m.dismissed_at is null and m.created_at > now() - interval '30 days'
  order by m.created_at, m.id limit 5
$$;

create function public.dismiss_dashboard_message(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.dashboard_messages set dismissed_at = now()
    where id = p_id and recipient_id = auth.uid() and dismissed_at is null
$$;

revoke all on function public.record_dashboard_browser(uuid, text), public.admin_weekly_people(),
  public.send_dashboard_message(uuid, uuid, text), public.my_dashboard_messages(),
  public.dismiss_dashboard_message(uuid) from public, anon;
grant execute on function public.record_dashboard_browser(uuid, text), public.admin_weekly_people(),
  public.send_dashboard_message(uuid, uuid, text), public.my_dashboard_messages(),
  public.dismiss_dashboard_message(uuid) to authenticated;
