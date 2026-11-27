-- Study together: a study shared between accounts and edited live.
--   shared_studies  one row per shared study: the whole canvas as JSON, a version number for safe concurrent saves
--   study_members   who is in each shared study (the owner and the editors who joined), with a display name
--   study_invites   invite links (a long random code); the owner can replace the link, which stops the old one working
-- Members read and save the canvas directly (row-level security); everything else goes through the functions below,
-- which check who is asking. Guests (anonymous accounts) can't share or join: they need a real account.

create table public.shared_studies (
  id         text primary key check (char_length(id) <= 128),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  data       jsonb not null check (pg_column_size(data) < 1500000),
  version    integer not null default 1,
  updated_at bigint not null default 0,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.shared_studies is 'Study Studio canvases shared between accounts (Study together).';

create table public.study_members (
  study_id     text not null references public.shared_studies (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null check (role in ('owner', 'editor')),
  display_name text check (char_length(display_name) <= 80),
  joined_at    timestamptz not null default now(),
  primary key (study_id, user_id)
);
create index study_members_user_idx on public.study_members (user_id);
comment on table public.study_members is 'Who is in each shared study.';

create table public.study_invites (
  code       text primary key check (char_length(code) between 24 and 64),
  study_id   text not null references public.shared_studies (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index study_invites_study_idx on public.study_invites (study_id);
comment on table public.study_invites is 'Invite links to shared studies.';

-- ── helpers (security definer, so policies can check membership without recursion) ──
create function public.is_study_member(p_study text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.study_members m where m.study_id = p_study and m.user_id = (select auth.uid()));
$$;
create function public.is_study_owner(p_study text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.study_members m where m.study_id = p_study and m.user_id = (select auth.uid()) and m.role = 'owner');
$$;
-- a real account: signed in, and not a guest
create function public.is_real_account() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select not coalesce(u.is_anonymous, false) from auth.users u where u.id = (select auth.uid())), false);
$$;
create function public.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select replace(pg_catalog.gen_random_uuid()::text, '-', '') || replace(pg_catalog.gen_random_uuid()::text, '-', '');
$$;

-- every save moves the version on by one and records who saved (so concurrent saves can't overwrite each other:
-- the app saves "where version = the one I started from" and merges when someone else saved first)
create function public.shared_study_saved() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_by := (select auth.uid());
  new.id := old.id;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end $$;
create trigger shared_study_saved before update on public.shared_studies for each row execute function public.shared_study_saved();

-- ── what people do (each checks who is asking) ──
-- share one of my studies: makes the shared copy, makes me its owner and returns an invite code
create function public.share_study(p_id text, p_data jsonb, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); owner uuid; code text;
begin
  if me is null or not public.is_real_account() then raise exception 'account_required'; end if;
  select s.owner_id into owner from public.shared_studies s where s.id = p_id;
  if owner is null then
    insert into public.shared_studies (id, owner_id, data, updated_at, updated_by)
    values (p_id, me, p_data, (extract(epoch from now()) * 1000)::bigint, me);
    insert into public.study_members (study_id, user_id, role, display_name) values (p_id, me, 'owner', left(nullif(trim(p_name), ''), 80));
  elsif owner <> me then
    raise exception 'not_owner';
  end if;
  select i.code into code from public.study_invites i where i.study_id = p_id and i.revoked_at is null order by i.created_at desc limit 1;
  if code is null then
    code := public.new_invite_code();
    insert into public.study_invites (code, study_id, created_by) values (code, p_id, me);
  end if;
  return code;
end $$;

-- the owner replaces the invite link (the old one stops working; people already in stay in)
create function public.reset_study_invite(p_study text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); code text;
begin
  if not public.is_study_owner(p_study) then raise exception 'not_owner'; end if;
  update public.study_invites set revoked_at = now() where study_id = p_study and revoked_at is null;
  code := public.new_invite_code();
  insert into public.study_invites (code, study_id, created_by) values (code, p_study, me);
  return code;
end $$;

-- join with an invite code; returns the study id (joining again is harmless)
create function public.join_study(p_code text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); sid text; members integer;
begin
  if me is null or not public.is_real_account() then raise exception 'account_required'; end if;
  select i.study_id into sid from public.study_invites i where i.code = p_code and i.revoked_at is null;
  if sid is null then raise exception 'invite_invalid'; end if;
  if exists (select 1 from public.study_members m where m.study_id = sid and m.user_id = me) then
    update public.study_members set display_name = coalesce(left(nullif(trim(p_name), ''), 80), display_name) where study_id = sid and user_id = me;
    return sid;
  end if;
  select count(*) into members from public.study_members m where m.study_id = sid;
  if members >= 12 then raise exception 'study_full'; end if;
  insert into public.study_members (study_id, user_id, role, display_name) values (sid, me, 'editor', left(nullif(trim(p_name), ''), 80));
  return sid;
end $$;

-- an editor leaves; the owner removes someone; the owner stops sharing (everyone else loses access, the owner keeps
-- the study on their own devices)
create function public.leave_study(p_study text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_study_owner(p_study) then raise exception 'owner_cannot_leave'; end if;
  delete from public.study_members where study_id = p_study and user_id = (select auth.uid());
end $$;
create function public.remove_study_member(p_study text, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_study_owner(p_study) then raise exception 'not_owner'; end if;
  delete from public.study_members where study_id = p_study and user_id = p_user and role <> 'owner';
end $$;
create function public.stop_sharing_study(p_study text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_study_owner(p_study) then raise exception 'not_owner'; end if;
  delete from public.shared_studies where id = p_study;
end $$;

revoke execute on function public.share_study(text, jsonb, text), public.reset_study_invite(text), public.join_study(text, text),
  public.leave_study(text), public.remove_study_member(text, uuid), public.stop_sharing_study(text),
  public.is_study_member(text), public.is_study_owner(text), public.is_real_account(), public.new_invite_code() from public, anon;
grant execute on function public.share_study(text, jsonb, text), public.reset_study_invite(text), public.join_study(text, text),
  public.leave_study(text), public.remove_study_member(text, uuid), public.stop_sharing_study(text),
  public.is_study_member(text), public.is_study_owner(text), public.is_real_account() to authenticated;

-- ── row-level security ──
alter table public.shared_studies enable row level security;
alter table public.study_members  enable row level security;
alter table public.study_invites  enable row level security;

create policy "members read"  on public.shared_studies for select to authenticated using (public.is_study_member(id));
create policy "members save"  on public.shared_studies for update to authenticated using (public.is_study_member(id)) with check (public.is_study_member(id));
create policy "members see each other" on public.study_members for select to authenticated using (public.is_study_member(study_id));
create policy "owner sees invites" on public.study_invites for select to authenticated using (public.is_study_owner(study_id));
-- no insert/delete policies: sharing, joining, leaving and removing go through the functions above

-- members may change only the canvas itself
revoke all on public.shared_studies, public.study_members, public.study_invites from anon, authenticated;
grant select on public.shared_studies, public.study_members, public.study_invites to authenticated;
grant update (data, updated_at) on public.shared_studies to authenticated;

-- ── live updates ──
alter publication supabase_realtime add table public.shared_studies, public.study_members;
