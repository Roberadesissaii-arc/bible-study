-- A teaching's view can be counted only once it is released (audit F07). Until now record_teaching_view checked only that
-- the id was in published_teachings, which lists held teachings too, so a teaching held back for its rights, or a
-- scheduled one before it opens, could gain views (production had one on a teaching still locked).
--   held         : held back until its rights are confirmed (src/content/media-holds.ts, HELD_TEACHINGS)
--   available_at : when a scheduled teaching opens (src/content/teaching-schedule.ts); null = open
-- tests/teaching-views-published.test.ts reads these updates from every migration in order and fails when they differ
-- from the code, so a new schedule or hold (or a release) comes with a migration of the same form.
-- Existing counts are left as they are.
-- Rollback: supabase/rollback/20261212000000_teaching_view_availability.down.sql

alter table public.published_teachings
  add column held boolean not null default false,
  add column available_at timestamptz;

update public.published_teachings set held = true where teaching_id = 'do-not-be-afraid';
update public.published_teachings set held = true where teaching_id = 'sure-of-what-we-cannot-see';
update public.published_teachings set held = true where teaching_id = 'the-lord-is-my-shepherd';
update public.published_teachings set held = true where teaching_id = 'while-he-was-still-far-off';

update public.published_teachings set available_at = '2026-12-05T11:00:00Z' where teaching_id = 'the-pleasure-and-the-price';
update public.published_teachings set available_at = '2026-12-06T11:00:00Z' where teaching_id = 'while-it-is-still-day';
update public.published_teachings set available_at = '2026-12-07T11:00:00Z' where teaching_id = 'chasing-the-wind';
update public.published_teachings set available_at = '2026-12-08T11:00:00Z' where teaching_id = 'what-pleases-the-lord';

create or replace function public.record_teaching_view(p_teaching text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  guest boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  guest_daily_cap constant integer := 200;  -- most anonymous guest counts one teaching can gain in a day
  counts boolean := true;
  t public.published_teachings%rowtype;
  n integer;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if p_teaching is null or p_teaching !~ '^[a-z0-9][a-z0-9-]{0,78}$' then raise exception 'bad_teaching'; end if;
  select * into t from public.published_teachings where teaching_id = p_teaching;
  if not found then raise exception 'unknown_teaching'; end if;
  -- held back, or scheduled and not open yet by the database's clock: nothing is counted
  if t.held or (t.available_at is not null and t.available_at > now()) then raise exception 'not_available'; end if;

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
