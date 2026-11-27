-- Huddle: a live Bible quiz. One person hosts, everyone else joins with a 6-digit code on their own device.
--   huddle_games      one row per game: the code, where the game is, and the open question WITHOUT its answer
--   huddle_questions  the questions with their answers: only the host can read them
--   huddle_players    who joined (a nickname each) and their scores
--   huddle_answers    one answer per player per question, checked and scored here, never by the browser
-- Everything that changes a game goes through the functions below, which check who is asking. Anyone signed in,
-- guests included, can host or play. Games left idle for 6 hours count as over.

create table public.huddle_games (
  id          uuid primary key default gen_random_uuid(),
  pin         text not null check (pin ~ '^[0-9]{6}$'),
  host_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 80),
  state       text not null default 'lobby' check (state in ('lobby', 'question', 'reveal', 'leaderboard', 'ended')),
  q_index     integer not null default -1,
  q_count     integer not null check (q_count between 1 and 30),
  current     jsonb,        -- the open question for players: { text, options, ref, time } (no answer)
  reveal      jsonb,        -- after the question closes: { answer, counts, answered }
  started_at  timestamptz,  -- when the open question started (server clock)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- a code is unique among games that are still going
create unique index huddle_games_live_pin on public.huddle_games (pin) where state <> 'ended';
create index huddle_games_host_idx on public.huddle_games (host_id);
comment on table public.huddle_games is 'Huddle live quiz games.';

create table public.huddle_questions (
  game_id uuid not null references public.huddle_games (id) on delete cascade,
  idx     integer not null,
  data    jsonb not null,   -- { text, options, answer, time, ref }
  primary key (game_id, idx)
);
create table public.huddle_players (
  game_id     uuid not null references public.huddle_games (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 24),
  score       integer not null default 0,
  streak      integer not null default 0,
  last_points integer not null default 0,
  joined_at   timestamptz not null default now(),
  primary key (game_id, user_id)
);
create unique index huddle_players_nick on public.huddle_players (game_id, lower(nickname));
create table public.huddle_answers (
  game_id uuid not null references public.huddle_games (id) on delete cascade,
  idx     integer not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  choice  integer not null,
  correct boolean not null,
  points  integer not null,
  ms      integer not null,
  at      timestamptz not null default now(),
  primary key (game_id, idx, user_id)
);

create function public.huddle_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger huddle_games_touch before update on public.huddle_games for each row execute function public.huddle_touch();

-- ── helpers ──
create function public.is_huddle_host(p_game uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.huddle_games g where g.id = p_game and g.host_id = (select auth.uid()));
$$;
create function public.is_huddle_player(p_game uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.huddle_players p where p.game_id = p_game and p.user_id = (select auth.uid()));
$$;

-- ── hosting ──
-- make a game from a list of questions; returns its id and code
create function public.huddle_create(p_title text, p_questions jsonb) returns table (id uuid, pin text)
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); gid uuid; code text; q jsonb; n integer; i integer := 0; opts jsonb; t integer;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  if jsonb_typeof(p_questions) <> 'array' then raise exception 'bad_questions'; end if;
  n := jsonb_array_length(p_questions);
  if n < 1 or n > 30 then raise exception 'bad_questions'; end if;
  if char_length(trim(coalesce(p_title, ''))) not between 1 and 80 then raise exception 'bad_title'; end if;
  -- tidy up: games idle for 6 hours are over; one host runs at most 3 games at once
  update public.huddle_games set state = 'ended' where state <> 'ended' and updated_at < now() - interval '6 hours';
  if (select count(*) from public.huddle_games g where g.host_id = me and g.state <> 'ended') >= 3 then raise exception 'too_many_games'; end if;
  loop
    code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.huddle_games g where g.pin = code and g.state <> 'ended');
  end loop;
  insert into public.huddle_games (pin, host_id, title, q_count) values (code, me, trim(p_title), n) returning huddle_games.id into gid;
  for q in select * from jsonb_array_elements(p_questions) loop
    opts := q -> 'options';
    if jsonb_typeof(q -> 'text') <> 'string' or char_length(q ->> 'text') not between 1 and 240
      or jsonb_typeof(opts) <> 'array' or jsonb_array_length(opts) not between 2 and 4
      or exists (select 1 from jsonb_array_elements(opts) o where jsonb_typeof(o) <> 'string' or char_length(o #>> '{}') not between 1 and 120)
      or jsonb_typeof(q -> 'answer') <> 'number' or (q ->> 'answer')::int not between 0 and jsonb_array_length(opts) - 1
    then raise exception 'bad_question %', i + 1; end if;
    t := least(60, greatest(5, coalesce((q ->> 'time')::int, 20)));
    insert into public.huddle_questions (game_id, idx, data)
    values (gid, i, jsonb_build_object('text', q ->> 'text', 'options', opts, 'answer', (q ->> 'answer')::int, 'time', t, 'ref', left(coalesce(q ->> 'ref', ''), 40)));
    i := i + 1;
  end loop;
  return query select gid, code;
end $$;

-- move the game on: lobby/leaderboard → next question (or the end) → reveal → leaderboard
create function public.huddle_advance(p_game uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare g public.huddle_games; q jsonb; counts jsonb; answered integer;
begin
  select * into g from public.huddle_games where id = p_game for update;
  if g.id is null or g.host_id <> (select auth.uid()) then raise exception 'not_host'; end if;
  if g.state = 'ended' then return 'ended'; end if;
  if g.state in ('lobby', 'leaderboard') then
    if g.q_index + 1 >= g.q_count then
      update public.huddle_games set state = 'ended', current = null where id = p_game; return 'ended';
    end if;
    select data into q from public.huddle_questions where game_id = p_game and idx = g.q_index + 1;
    update public.huddle_games set state = 'question', q_index = g.q_index + 1, reveal = null, started_at = now(),
      current = jsonb_build_object('text', q -> 'text', 'options', q -> 'options', 'ref', q -> 'ref', 'time', q -> 'time')
    where id = p_game;
    return 'question';
  elsif g.state = 'question' then
    select data into q from public.huddle_questions where game_id = p_game and idx = g.q_index;
    select coalesce(jsonb_agg(c order by k), '[]'::jsonb), coalesce(sum(c), 0) into counts, answered
    from (select k, (select count(*) from public.huddle_answers a where a.game_id = p_game and a.idx = g.q_index and a.choice = k) as c
          from generate_series(0, jsonb_array_length(q -> 'options') - 1) k) s;
    update public.huddle_games set state = 'reveal', reveal = jsonb_build_object('answer', q -> 'answer', 'counts', counts, 'answered', answered) where id = p_game;
    return 'reveal';
  else -- reveal
    if g.q_index + 1 >= g.q_count then update public.huddle_games set state = 'ended', current = null where id = p_game; return 'ended'; end if;
    update public.huddle_games set state = 'leaderboard' where id = p_game;
    return 'leaderboard';
  end if;
end $$;

create function public.huddle_end(p_game uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_huddle_host(p_game) then raise exception 'not_host'; end if;
  update public.huddle_games set state = 'ended', current = null where id = p_game;
end $$;

create function public.huddle_remove_player(p_game uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_huddle_host(p_game) then raise exception 'not_host'; end if;
  delete from public.huddle_players where game_id = p_game and user_id = p_user;
end $$;

-- ── playing ──
-- join with the code and a nickname; returns the game id (joining again keeps your score)
create function public.huddle_join(p_pin text, p_nick text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); g public.huddle_games; nick text;
begin
  if me is null then raise exception 'sign_in_required'; end if;
  select * into g from public.huddle_games where pin = trim(p_pin) and state <> 'ended' and updated_at > now() - interval '6 hours';
  if g.id is null then raise exception 'game_not_found'; end if;
  nick := regexp_replace(trim(coalesce(p_nick, '')), '\s+', ' ', 'g');
  if char_length(nick) not between 1 and 24 then raise exception 'bad_nickname'; end if;
  if exists (select 1 from public.huddle_players p where p.game_id = g.id and p.user_id = me) then
    if exists (select 1 from public.huddle_players p where p.game_id = g.id and lower(p.nickname) = lower(nick) and p.user_id <> me) then raise exception 'nickname_taken'; end if;
    update public.huddle_players set nickname = nick where game_id = g.id and user_id = me;
    return g.id;
  end if;
  if exists (select 1 from public.huddle_players p where p.game_id = g.id and lower(p.nickname) = lower(nick)) then raise exception 'nickname_taken'; end if;
  if (select count(*) from public.huddle_players p where p.game_id = g.id) >= 100 then raise exception 'game_full'; end if;
  insert into public.huddle_players (game_id, user_id, nickname) values (g.id, me, nick);
  return g.id;
end $$;

-- answer the open question; scored here: a correct answer earns 500–1000 by speed, plus 100 per streak (up to 500)
create function public.huddle_answer(p_game uuid, p_idx integer, p_choice integer) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); g public.huddle_games; q jsonb; ms integer; ok boolean; pts integer := 0; st integer;
begin
  select * into g from public.huddle_games where id = p_game;
  if g.id is null or not public.is_huddle_player(p_game) then raise exception 'not_in_game'; end if;
  if g.state <> 'question' or g.q_index <> p_idx then raise exception 'question_closed'; end if;
  select data into q from public.huddle_questions where game_id = p_game and idx = p_idx;
  if p_choice < 0 or p_choice >= jsonb_array_length(q -> 'options') then raise exception 'bad_choice'; end if;
  ms := greatest(0, (extract(epoch from (now() - g.started_at)) * 1000)::int);
  if ms > (q ->> 'time')::int * 1000 + 1500 then raise exception 'too_late'; end if;
  ok := p_choice = (q ->> 'answer')::int;
  select streak into st from public.huddle_players where game_id = p_game and user_id = me;
  if ok then pts := 500 + greatest(0, round(500 * (1 - ms::numeric / ((q ->> 'time')::int * 1000))))::int + least(st, 5) * 100; end if;
  insert into public.huddle_answers (game_id, idx, user_id, choice, correct, points, ms) values (p_game, p_idx, me, p_choice, ok, pts, ms)
  on conflict do nothing;
  if not found then raise exception 'already_answered'; end if;
  update public.huddle_players set score = score + pts, last_points = pts, streak = case when ok then streak + 1 else 0 end
  where game_id = p_game and user_id = me;
end $$;

revoke execute on function public.huddle_create(text, jsonb), public.huddle_advance(uuid), public.huddle_end(uuid), public.huddle_remove_player(uuid, uuid),
  public.huddle_join(text, text), public.huddle_answer(uuid, integer, integer), public.is_huddle_host(uuid), public.is_huddle_player(uuid) from public, anon;
grant execute on function public.huddle_create(text, jsonb), public.huddle_advance(uuid), public.huddle_end(uuid), public.huddle_remove_player(uuid, uuid),
  public.huddle_join(text, text), public.huddle_answer(uuid, integer, integer), public.is_huddle_host(uuid), public.is_huddle_player(uuid) to authenticated;

-- ── row-level security: the host and the players see their game; only the host sees the answers ──
alter table public.huddle_games     enable row level security;
alter table public.huddle_questions enable row level security;
alter table public.huddle_players   enable row level security;
alter table public.huddle_answers   enable row level security;
create policy "host and players see the game" on public.huddle_games for select to authenticated using (host_id = (select auth.uid()) or public.is_huddle_player(id));
create policy "only the host sees the questions" on public.huddle_questions for select to authenticated using (public.is_huddle_host(game_id));
create policy "host and players see the players" on public.huddle_players for select to authenticated using (public.is_huddle_host(game_id) or public.is_huddle_player(game_id));
create policy "host sees answers; players see their own" on public.huddle_answers for select to authenticated using (public.is_huddle_host(game_id) or user_id = (select auth.uid()));
revoke all on public.huddle_games, public.huddle_questions, public.huddle_players, public.huddle_answers from anon, authenticated;
grant select on public.huddle_games, public.huddle_questions, public.huddle_players, public.huddle_answers to authenticated;

alter publication supabase_realtime add table public.huddle_games, public.huddle_players, public.huddle_answers;
