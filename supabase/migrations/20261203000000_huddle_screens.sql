-- Huddle on a TV: a second screen shows a game's big stage while the host runs it from their phone (the remote).
--   The TV opens /tv, signs in as a guest like everyone else and asks for a 4-letter code (huddle_screen_open).
--   The host types that code on their phone (huddle_screen_pair). From then on the TV may READ the game row and the
--   players, exactly what a player can read: never the answer key (huddle_questions) and never anyone's answers
--   (huddle_answers). It gets the number of answers so far through huddle_screen_answered, a count and nothing else.
--   A TV can't move the game on, answer, or join; it isn't a player.
-- Unpaired codes last 30 minutes, and only an unpaired screen (or one already showing this host's game) can be paired.
-- Rollback: supabase/rollback/20261203000000_huddle_screens.down.sql
create table public.huddle_screens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,   -- the TV's own (guest) account
  code       text not null check (code ~ '^[A-Z]{4}$'),
  game_id    uuid references public.huddle_games (id) on delete set null,  -- the game it shows, once paired
  host_id    uuid references auth.users (id) on delete set null,           -- who paired it
  cover      text check (cover is null or cover ~ '^[0-9A-Z]{3}$'),         -- the quiz's book cover, for the lobby
  created_at timestamptz not null default now(),
  paired_at  timestamptz
);
create unique index huddle_screens_code on public.huddle_screens (code);
create index huddle_screens_game_idx on public.huddle_screens (game_id);
create index huddle_screens_user_idx on public.huddle_screens (user_id);
create index huddle_screens_host_idx on public.huddle_screens (host_id);
comment on table public.huddle_screens is 'Huddle: TVs (second screens) showing a game; read-only, never the answers.';

create function public.is_huddle_screen(p_game uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.huddle_screens s where s.game_id = p_game and s.user_id = (select auth.uid()));
$$;

-- the TV: a fresh 4-letter code (any earlier screen of this TV is dropped)
create function public.huddle_screen_open() returns table (id uuid, code text)
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); c text; sid uuid; a constant text := 'BCDFGHJKLMNPQRSTVWXZ';
begin
  if me is null then raise exception 'sign_in_required'; end if;
  delete from public.huddle_screens s where s.user_id = me
    or (s.game_id is null and s.created_at < now() - interval '30 minutes') or s.created_at < now() - interval '12 hours';
  loop
    c := substr(a, 1 + floor(random() * 20)::int, 1) || substr(a, 1 + floor(random() * 20)::int, 1)
      || substr(a, 1 + floor(random() * 20)::int, 1) || substr(a, 1 + floor(random() * 20)::int, 1);
    exit when not exists (select 1 from public.huddle_screens s where s.code = c);
  end loop;
  insert into public.huddle_screens (user_id, code) values (me, c) returning huddle_screens.id into sid;
  return query select sid, c;
end $$;

-- the host: show my game on the TV with this code
create function public.huddle_screen_pair(p_game uuid, p_code text, p_cover text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); sid uuid; cv text := nullif(upper(trim(coalesce(p_cover, ''))), '');
  c text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
begin
  if not public.is_huddle_host(p_game) then raise exception 'not_host'; end if;
  if (select g.state from public.huddle_games g where g.id = p_game) = 'ended' then raise exception 'game_over'; end if;
  if cv is not null and cv !~ '^[0-9A-Z]{3}$' then cv := null; end if;
  update public.huddle_screens s set game_id = p_game, host_id = me, cover = cv, paired_at = now()
  where s.code = c and ((s.game_id is null and s.created_at > now() - interval '30 minutes') or s.host_id = me)
  returning s.id into sid;
  if sid is null then raise exception 'screen_not_found'; end if;
  return sid;
end $$;

-- the host: the TVs showing one of my games move to my new one (Play again)
create function public.huddle_screen_follow(p_from uuid, p_to uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_huddle_host(p_from) or not public.is_huddle_host(p_to) then raise exception 'not_host'; end if;
  update public.huddle_screens s set game_id = p_to, paired_at = now() where s.game_id = p_from and s.host_id = (select auth.uid());
  get diagnostics n = row_count;
  return n;
end $$;

-- the host: take the game off the TVs (they show a fresh pairing screen; their code is valid again for 30 minutes)
create function public.huddle_screen_unpair(p_game uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_huddle_host(p_game) then raise exception 'not_host'; end if;
  update public.huddle_screens s set game_id = null, host_id = null, cover = null, paired_at = null, created_at = now() where s.game_id = p_game;
end $$;

-- the host or a paired TV: how many have answered the open question (a count, never who or what)
create function public.huddle_screen_answered(p_game uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare g public.huddle_games;
begin
  if not (public.is_huddle_host(p_game) or public.is_huddle_screen(p_game)) then raise exception 'not_in_game'; end if;
  select * into g from public.huddle_games where id = p_game;
  return (select count(*) from public.huddle_answers a where a.game_id = p_game and a.idx = g.q_index)::int;
end $$;

revoke execute on function public.is_huddle_screen(uuid), public.huddle_screen_open(), public.huddle_screen_pair(uuid, text, text),
  public.huddle_screen_follow(uuid, uuid), public.huddle_screen_unpair(uuid), public.huddle_screen_answered(uuid) from public, anon;
grant execute on function public.is_huddle_screen(uuid), public.huddle_screen_open(), public.huddle_screen_pair(uuid, text, text),
  public.huddle_screen_follow(uuid, uuid), public.huddle_screen_unpair(uuid), public.huddle_screen_answered(uuid) to authenticated;

-- ── row-level security: a paired TV reads the game and the players (as a player can); nothing else ──
create policy "paired screens see the game" on public.huddle_games for select to authenticated using (public.is_huddle_screen(id));
create policy "paired screens see the players" on public.huddle_players for select to authenticated using (public.is_huddle_screen(game_id));
alter table public.huddle_screens enable row level security;
create policy "a screen sees itself; the host sees theirs" on public.huddle_screens for select to authenticated
  using (user_id = (select auth.uid()) or host_id = (select auth.uid()));
revoke all on public.huddle_screens from anon, authenticated;
grant select on public.huddle_screens to authenticated;

alter publication supabase_realtime add table public.huddle_screens;
