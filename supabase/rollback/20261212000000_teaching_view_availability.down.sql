-- undoes supabase/migrations/20261212000000_teaching_view_availability.sql: record_teaching_view checks only that the id
-- is listed again, and the two columns go. Counts are untouched.
create or replace function public.record_teaching_view(p_teaching text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  guest boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  guest_daily_cap constant integer := 200;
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

alter table public.published_teachings drop column if exists available_at, drop column if exists held;
