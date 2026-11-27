-- undoes supabase/migrations/20261202000000_boards_sync.sql. It deletes every account's synced 'boards' row first (the
-- boards stay on each device that has them), because the old constraint can't come back while such rows exist.
-- Run it only with the owner's approval.
delete from public.user_state where name = 'boards';
alter table public.user_state drop constraint user_state_name_check;
alter table public.user_state add constraint user_state_name_check
  check (name in ('prefs', 'reading', 'plans', 'practice', 'studio'));
