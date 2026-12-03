-- Undo 20261208000000_account_deletion_fix.sql: puts back the trigger from 20261206000000_hardening.sql.
-- Changes no rows. Attribution cleared by the fix stays cleared (null is always valid).
-- WARNING: this brings the defect back: deleting an account that made the last save to a study owned by someone else
-- fails again. Then remove the record:  delete from app_private.migrations where name = '20261208000000_account_deletion_fix.sql';
create or replace function public.shared_study_saved() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.data is distinct from old.data then
    new.version := old.version + 1;
    new.updated_by := (select auth.uid());
  else
    new.version := old.version;
    new.updated_by := old.updated_by;
  end if;
  new.id := old.id;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end $$;
