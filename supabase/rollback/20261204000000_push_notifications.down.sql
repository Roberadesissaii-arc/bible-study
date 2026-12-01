-- Undo 20261204000000_push_notifications.sql: removes the push functions and every stored push address. Devices that
-- had notifications on simply stop receiving them; the Profile switch shows off again once the app can't save it.
drop function if exists public.push_unsubscribe(text);
drop function if exists public.push_subscribe(text, text, text, text[]);
drop table if exists public.push_subscriptions;
