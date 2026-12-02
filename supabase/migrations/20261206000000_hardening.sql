-- Production hardening (audit findings F05, F06, F09, F10, F11, F20, F21).
-- Written to keep every existing row: new size checks are NOT VALID (they apply to new and changed rows only), caps only
-- refuse new rows, and analytics over the rate are dropped silently instead of failing the app.
-- Rollback: supabase/rollback/20261206000000_hardening.down.sql
-- NOT applied to production by the remediation work: the owner applies it (npm run db:migrate) after review.

-- ── F20: people may not change their own guest flag (the auth triggers keep it in step with auth.users) ──
revoke update (is_guest) on public.profiles from authenticated;

-- ── F10: size limits on what each person stores (existing rows are left as they are) ──
alter table public.notes      add constraint notes_data_size      check (pg_column_size(data) <= 131072)  not valid;
alter table public.highlights add constraint highlights_data_size check (pg_column_size(data) <= 16384)   not valid;
alter table public.bookmarks  add constraint bookmarks_data_size  check (pg_column_size(data) <= 16384)   not valid;
alter table public.studies    add constraint studies_data_size    check (pg_column_size(data) <= 1500000) not valid;
alter table public.my_plans   add constraint my_plans_data_size   check (pg_column_size(data) <= 262144)  not valid;
alter table public.user_state add constraint user_state_data_size check (pg_column_size(data) <= 1048576) not valid;

-- ── F10: how many rows one person may keep in each table (far above real use) ──
create function public.enforce_row_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cap integer := tg_argv[0]::integer; n integer;
begin
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n >= cap then raise exception 'row_limit' using errcode = '54000', detail = format('%s allows %s rows per person', tg_table_name, cap); end if;
  return new;
end $$;
revoke execute on function public.enforce_row_cap() from public, anon, authenticated;
create trigger notes_row_cap      before insert on public.notes      for each row execute function public.enforce_row_cap('5000');
create trigger highlights_row_cap before insert on public.highlights for each row execute function public.enforce_row_cap('20000');
create trigger bookmarks_row_cap  before insert on public.bookmarks  for each row execute function public.enforce_row_cap('5000');
create trigger studies_row_cap    before insert on public.studies    for each row execute function public.enforce_row_cap('500');
create trigger my_plans_row_cap   before insert on public.my_plans   for each row execute function public.enforce_row_cap('300');

-- ── F10: analytics: at most 120 events per person per 10 minutes; extra rows are dropped without an error ──
create index if not exists events_user_at_idx on public.events (user_id, at desc);
create function public.events_rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is null then return null; end if;
  if (select count(*) from public.events e where e.user_id = new.user_id and e.at > now() - interval '10 minutes') >= 120 then
    return null;
  end if;
  return new;
end $$;
revoke execute on function public.events_rate_limit() from public, anon, authenticated;
create trigger events_rate_limit before insert on public.events for each row execute function public.events_rate_limit();

-- ── F11: push addresses must belong to a real browser push service ──
create function public.push_endpoint_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|android\.googleapis\.com)/[^\s#]*$' and length(p) <= 1000
$$;
alter table public.push_subscriptions add constraint push_endpoint_service check (public.push_endpoint_ok(endpoint)) not valid;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_topics text[])
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if not public.push_endpoint_ok(p_endpoint) then raise exception 'endpoint_not_allowed' using errcode = '22023'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id <> me;
  if not exists (select 1 from public.push_subscriptions where endpoint = p_endpoint)
     and (select count(*) from public.push_subscriptions where user_id = me) >= 10 then
    raise exception 'too_many_devices';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth, topics)
  values (p_endpoint, me, p_p256dh, p_auth, coalesce(p_topics, '{teachings,podcasts,updates}'))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, topics = excluded.topics, updated_at = now();
end $$;
create or replace function public.push_unsubscribe(p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;
revoke all on function public.push_subscribe(text, text, text, text[]), public.push_unsubscribe(text) from public, anon;
grant execute on function public.push_subscribe(text, text, text, text[]), public.push_unsubscribe(text) to authenticated;

-- ── F09: the live Study together channel is private, and moves when someone leaves or is removed ──
-- The channel is `study-live:<study id>:<live_key>`, joined with { private: true }; Realtime checks the policies below
-- on join and on send. A Realtime check happens when a socket JOINS, so removing someone from study_members does not
-- cut a socket that is already open. Therefore every removal rotates live_key: the remaining members (who can read the
-- new key, and get the row change live) rejoin the new channel; the removed person can't read the new key and can't
-- join it, and is left alone on the old channel, where nothing is sent any more.
alter table public.shared_studies add column live_key uuid not null default gen_random_uuid();
-- only the database changes the key; members keep update rights on data and updated_at only
create function public.can_use_live_topic(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shared_studies s
    join public.study_members m on m.study_id = s.id and m.user_id = (select auth.uid())
    where p_topic = 'study-live:' || s.id || ':' || s.live_key::text
  );
$$;
revoke execute on function public.can_use_live_topic(text) from public, anon;
grant execute on function public.can_use_live_topic(text) to authenticated;
create policy "study members receive live" on realtime.messages for select to authenticated
  using (realtime.topic() like 'study-live:%' and public.can_use_live_topic(realtime.topic()));
create policy "study members send live" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'study-live:%' and public.can_use_live_topic(realtime.topic()));

-- rotate the key whenever a member leaves or is removed
create function public.rotate_live_key() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.shared_studies set live_key = gen_random_uuid() where id = old.study_id;
  return old;
end $$;
revoke execute on function public.rotate_live_key() from public, anon, authenticated;
create trigger study_members_rotate_live_key after delete on public.study_members for each row execute function public.rotate_live_key();

-- a save moves the version on only when the canvas itself changes (a key rotation must not look like a save)
create or replace function public.shared_study_saved() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.data is distinct from old.data then
    new.version := old.version + 1;
    new.updated_by := (select auth.uid());
  else
    new.version := old.version;
    new.updated_by := old.updated_by;
  end if;
  new.id := old.id;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end $$;

-- ── F21: a person's daily use, checked and added in one statement (no overshoot under concurrent requests) ──
create function public.consume_usage(p_user uuid, p_day date, p_field text, p_amount integer, p_limit integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare total integer;
begin
  if p_field not in ('guide', 'voice_chars', 'pictures') then raise exception 'unknown usage field %', p_field; end if;
  if p_amount < 0 then raise exception 'negative amount'; end if;
  insert into public.usage_daily (user_id, day) values (p_user, p_day) on conflict do nothing;
  execute format('update public.usage_daily set %I = %I + $1 where user_id = $2 and day = $3 and %I + $1 <= $4 returning %I', p_field, p_field, p_field, p_field)
    into total using p_amount, p_user, p_day, p_limit;
  return total; -- null: over the limit, nothing added
end $$;
revoke execute on function public.consume_usage(uuid, date, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_usage(uuid, date, text, integer, integer) to service_role;

-- ── F05 / F06: provider budgets for the whole site (tokens, characters, pictures), durable and atomic ──
create table public.provider_spend (
  key        text primary key check (char_length(key) <= 120), -- e.g. deepseek-tokens:day:2026-12-05
  used       bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.provider_spend enable row level security; -- no policies: the server (service role) only
revoke all on public.provider_spend from anon, authenticated;

-- reserve `p_amount` within `p_limit`; returns the new total, or null when it would pass the limit (nothing reserved)
create function public.budget_reserve(p_key text, p_amount bigint, p_limit bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare total bigint;
begin
  if p_amount < 0 or p_limit < 0 then raise exception 'negative amount'; end if;
  insert into public.provider_spend (key) values (p_key) on conflict do nothing;
  update public.provider_spend set used = used + p_amount, updated_at = now()
    where key = p_key and used + p_amount <= p_limit returning used into total;
  return total;
end $$;
-- correct a reservation once the real amount is known (may be negative; never below zero)
create function public.budget_adjust(p_key text, p_delta bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare total bigint;
begin
  insert into public.provider_spend (key) values (p_key) on conflict do nothing;
  update public.provider_spend set used = greatest(0, used + p_delta), updated_at = now() where key = p_key returning used into total;
  return total;
end $$;
revoke execute on function public.budget_reserve(text, bigint, bigint), public.budget_adjust(text, bigint) from public, anon, authenticated;
grant execute on function public.budget_reserve(text, bigint, bigint), public.budget_adjust(text, bigint) to service_role;
