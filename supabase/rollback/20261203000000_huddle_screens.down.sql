-- undoes supabase/migrations/20261203000000_huddle_screens.sql: no TV screens (games and players are untouched)
alter publication supabase_realtime drop table public.huddle_screens;
drop policy "paired screens see the game" on public.huddle_games;
drop policy "paired screens see the players" on public.huddle_players;
drop function public.huddle_screen_answered(uuid);
drop function public.huddle_screen_unpair(uuid);
drop function public.huddle_screen_follow(uuid, uuid);
drop function public.huddle_screen_pair(uuid, text, text);
drop function public.huddle_screen_open();
drop function public.is_huddle_screen(uuid);
drop table public.huddle_screens;
