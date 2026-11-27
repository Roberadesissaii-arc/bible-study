-- A reminder belongs to the existing membership and disappears when access ends.
alter table public.study_members add column reminder_id uuid;

create function public.notify_study_member(p_study text, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_study_owner(p_study) then raise exception 'not_owner'; end if;
  update public.study_members set reminder_id = gen_random_uuid()
    where study_id = p_study and user_id = p_user and role = 'editor';
  if not found then raise exception 'member_missing'; end if;
end;
$$;

create function public.dismiss_study_notification(p_study text, p_notice uuid)
returns void language sql security definer set search_path = '' as $$
  update public.study_members set reminder_id = null
    where study_id = p_study and user_id = auth.uid() and reminder_id = p_notice;
$$;
revoke all on function public.notify_study_member(text, uuid), public.dismiss_study_notification(text, uuid) from public, anon;
grant execute on function public.notify_study_member(text, uuid), public.dismiss_study_notification(text, uuid) to authenticated;
