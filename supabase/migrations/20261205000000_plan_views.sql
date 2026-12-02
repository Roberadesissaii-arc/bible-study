-- How many distinct people have opened each study plan (guests and signed-in accounts).
-- One count per person per plan; refreshing or opening it again does not add another.
-- Rollback: supabase/rollback/20261205000000_plan_views.down.sql
create table public.plan_views (
  plan_id text primary key check (plan_id ~ '^[a-z0-9][a-z0-9-]{0,78}$'),
  views   integer not null default 0 check (views >= 0)
);

create table public.plan_viewers (
  plan_id text not null references public.plan_views (plan_id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

create function public.record_plan_view(p_plan text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n integer;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if p_plan is null or p_plan !~ '^[a-z0-9][a-z0-9-]{0,78}$' then raise exception 'bad_plan'; end if;
  insert into public.plan_views (plan_id) values (p_plan) on conflict (plan_id) do nothing;
  insert into public.plan_viewers (plan_id, user_id) values (p_plan, me) on conflict do nothing;
  if found then
    update public.plan_views set views = views + 1 where plan_id = p_plan;
  end if;
  select views into n from public.plan_views where plan_id = p_plan;
  return n;
end $$;

revoke all on function public.record_plan_view(text) from public, anon;
grant execute on function public.record_plan_view(text) to authenticated;

alter table public.plan_views enable row level security;
alter table public.plan_viewers enable row level security;
create policy "anyone can read plan view counts" on public.plan_views for select to anon, authenticated using (true);
revoke all on public.plan_views, public.plan_viewers from public, anon, authenticated;
grant select on public.plan_views to anon, authenticated;
