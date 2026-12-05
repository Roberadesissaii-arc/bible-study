-- Rollback of 20261213000000_sync_tombstones.sql. The app keeps working without the table (deletions then work as
-- before: a stale device can bring a deleted item back). Deletion records are lost; the items themselves are untouched.
drop table if exists public.sync_tombstones;
drop function if exists public.sync_tombstone_keep_latest();
