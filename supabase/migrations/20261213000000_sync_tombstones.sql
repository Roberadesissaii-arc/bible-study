-- Deleted items stay deleted (post-launch audit F10). Until now a note, highlight, bookmark, study or custom plan deleted
-- on one device came back when another device that still held a copy connected: on connect the device's items and the
-- account's rows are combined, so the stale copy looked like a new item and was saved again.
-- Each deletion now leaves a small record here: which item, and the version (its sync stamp) that was deleted. On
-- connect a device drops any copy whose stamp is at or below that record. A copy edited after the deleted version
-- (a higher stamp) is kept, so an edit is never lost to a deletion it hadn't seen.
-- The app keeps working without this table (it then deletes as before), so it can be applied before or after a deploy.
-- Rollback: supabase/rollback/20261213000000_sync_tombstones.down.sql

create table public.sync_tombstones (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tbl text not null check (tbl in ('notes', 'highlights', 'bookmarks', 'studies', 'my_plans')),
  id text not null check (char_length(id) <= 128),
  stamp bigint not null default 0 check (stamp >= 0),
  deleted_at timestamptz not null default now(),
  primary key (user_id, tbl, id)
);

alter table public.sync_tombstones enable row level security;
create policy "own rows: read" on public.sync_tombstones for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: add" on public.sync_tombstones for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows: change" on public.sync_tombstones for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- two devices deleting the same item: the record keeps the later version, whichever arrives last
create function public.sync_tombstone_keep_latest() returns trigger language plpgsql set search_path = '' as $$
begin
  new.stamp := greatest(old.stamp, new.stamp);
  new.deleted_at := greatest(old.deleted_at, new.deleted_at);
  return new;
end $$;
create trigger keep_latest before update on public.sync_tombstones for each row execute function public.sync_tombstone_keep_latest();
revoke execute on function public.sync_tombstone_keep_latest() from public, anon, authenticated;

-- signed-out visitors have no policy here; signed-in people (and guests) read, add and update their own records only.
-- Nobody deletes a record through the API: it goes with the account.
revoke all on public.sync_tombstones from anon;
revoke delete, truncate, trigger, references on public.sync_tombstones from authenticated;
grant select, insert, update on public.sync_tombstones to authenticated;
