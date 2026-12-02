-- Undo 20261206000000_hardening.sql (keeps every row that exists).
drop function if exists public.budget_adjust(text, bigint);
drop function if exists public.budget_reserve(text, bigint, bigint);
drop table if exists public.provider_spend;
drop function if exists public.consume_usage(uuid, date, text, integer, integer);
drop policy if exists "study members send live" on realtime.messages;
drop policy if exists "study members receive live" on realtime.messages;
drop trigger if exists study_members_rotate_live_key on public.study_members;
drop function if exists public.rotate_live_key();
drop function if exists public.can_use_live_topic(text);
alter table public.shared_studies drop column if exists live_key;
create or replace function public.shared_study_saved() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_by := (select auth.uid());
  new.id := old.id;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end $$;
alter table public.push_subscriptions drop constraint if exists push_endpoint_service;
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_topics text[])
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from push_subscriptions where endpoint = p_endpoint and user_id <> me;
  if not exists (select 1 from push_subscriptions where endpoint = p_endpoint)
     and (select count(*) from push_subscriptions where user_id = me) >= 10 then
    raise exception 'too_many_devices';
  end if;
  insert into push_subscriptions (endpoint, user_id, p256dh, auth, topics)
  values (p_endpoint, me, p_p256dh, p_auth, coalesce(p_topics, '{teachings,podcasts,updates}'))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, topics = excluded.topics, updated_at = now();
end $$;
create or replace function public.push_unsubscribe(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;
drop function if exists public.push_endpoint_ok(text);
drop trigger if exists events_rate_limit on public.events;
drop function if exists public.events_rate_limit();
drop index if exists public.events_user_at_idx;
drop trigger if exists notes_row_cap on public.notes;
drop trigger if exists highlights_row_cap on public.highlights;
drop trigger if exists bookmarks_row_cap on public.bookmarks;
drop trigger if exists studies_row_cap on public.studies;
drop trigger if exists my_plans_row_cap on public.my_plans;
drop function if exists public.enforce_row_cap();
alter table public.notes      drop constraint if exists notes_data_size;
alter table public.highlights drop constraint if exists highlights_data_size;
alter table public.bookmarks  drop constraint if exists bookmarks_data_size;
alter table public.studies    drop constraint if exists studies_data_size;
alter table public.my_plans   drop constraint if exists my_plans_data_size;
alter table public.user_state drop constraint if exists user_state_data_size;
grant update (is_guest) on public.profiles to authenticated;
