-- undoes supabase/migrations/20261201000000_huddle_avatar.sql: the two-argument join again, and no avatar column
drop function public.huddle_join(text, text, text);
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
revoke execute on function public.huddle_join(text, text) from public, anon;
grant execute on function public.huddle_join(text, text) to authenticated;
alter table public.huddle_players drop column avatar;
