-- undoes supabase/migrations/20261207000000_plan_views_private.sql: back to 20261205000000_plan_views.sql as it was
-- (record_plan_view for any well-formed id, every count readable). plan_views and plan_viewers rows are kept.
create or replace function public.record_plan_view(p_plan text)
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

drop policy if exists "anyone can read published plan view counts" on public.plan_views;
create policy "anyone can read plan view counts" on public.plan_views for select to anon, authenticated using (true);
alter table public.plan_views drop constraint if exists plan_views_not_personal;
drop table if exists public.plan_view_guest_days;
drop table if exists public.published_plans;
