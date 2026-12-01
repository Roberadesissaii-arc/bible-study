-- Phone notifications (web push): each device that turns notifications on in Profile stores its push address here,
-- with the topics it wants (new teachings, new podcasts, app updates). The browser gives the address; only the server's
-- send command (scripts/push.mts, with the secret key) reads them all. Nobody writes the table directly: the two
-- functions below check who is asking. Guests (anonymous accounts) may subscribe too; signed-out visitors may not.
-- Rollback: supabase/rollback/20261204000000_push_notifications.down.sql
-- Tested on a local stack (scripts/push-test.mjs 17/17, scripts/push-e2e.mjs 14/14), then applied to production with the
-- owner’s approval (1 Dec 2026: "yes, I wanted to push and merge to the production database").
create table public.push_subscriptions (
  endpoint   text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null check (length(p256dh) between 40 and 200),
  auth       text not null check (length(auth) between 10 and 100),
  topics     text[] not null default '{teachings,podcasts,updates}'
             check (topics <@ array['teachings', 'podcasts', 'updates']::text[]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
-- a person may see their own devices (the Profile switch reads its state from the browser, not from here)
create policy "own push devices" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
revoke all on public.push_subscriptions from anon, authenticated;
grant select on public.push_subscriptions to authenticated;

-- Turn notifications on (or change topics) for this device. The endpoint is the device's own secret address, so a
-- device that was used by another account before takes the row over. At most 10 devices per account.
create function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_topics text[])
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

-- Turn notifications off for this device (only your own).
create function public.push_unsubscribe(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;

revoke all on function public.push_subscribe(text, text, text, text[]) from public, anon;
revoke all on function public.push_unsubscribe(text) from public, anon;
grant execute on function public.push_subscribe(text, text, text, text[]) to authenticated;
grant execute on function public.push_unsubscribe(text) to authenticated;
