-- Bible Board: saved boards follow the account. They sync like the other small documents, as one user_state row
-- named 'boards' (row-level security and Realtime already cover user_state), so the only change is allowing the name.
-- Tested on a local stack, then applied to production with the owner’s approval (27 Nov 2026).
-- Until it's applied the app keeps boards on the device: the database refuses the row (23514) and sync stops trying.
-- Rollback: supabase/rollback/20261202000000_boards_sync.down.sql
alter table public.user_state drop constraint user_state_name_check;
alter table public.user_state add constraint user_state_name_check
  check (name in ('prefs', 'reading', 'plans', 'practice', 'studio', 'boards'));
