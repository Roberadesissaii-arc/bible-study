-- Deleting an account must work when that person made the last save to a shared study someone else owns.
--
-- shared_studies.updated_by references auth.users ON DELETE SET NULL. That foreign-key action is an UPDATE that changes
-- only updated_by. The shared_study_saved trigger (20261206000000_hardening.sql) treats every update that leaves `data`
-- alone as "not a save" and put the old updated_by back, so the deleted person's id was restored:
--   * if their membership was deleted in the same statement (the usual case), the key rotation that follows updates
--     the row again in the same transaction, PostgreSQL re-checks the key, and the whole account deletion fails (23503);
--   * if they had already left the study, the check is skipped and the row keeps the id of an account that no longer exists.
--
-- Fix: when the canvas is unchanged, updated_by may be cleared (that is how the foreign key removes a deleted account)
-- but never changed to anyone else. People can't send updated_by at all (members may update only `data` and
-- `updated_at`), and a save that changes the canvas still records the saver from auth.uid(), so attribution can't be
-- forged. Ownership, id and created_at stay fixed as before.
create or replace function public.shared_study_saved() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.data is distinct from old.data then
    new.version := old.version + 1;
    new.updated_by := (select auth.uid());
  else
    new.version := old.version;
    if new.updated_by is not null then
      new.updated_by := old.updated_by;
    end if;
  end if;
  new.id := old.id;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end $$;

-- Rows left pointing at an account that was deleted after its owner had left the study: clear the attribution.
-- (Through the trigger above: version and canvas unchanged.)
update public.shared_studies s set updated_by = null
where s.updated_by is not null and not exists (select 1 from auth.users u where u.id = s.updated_by);
