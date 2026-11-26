# Connecting Supabase

The app saves everything on the device first and, once Supabase is connected, syncs it to the person's account
(guest at first, Google to sync across devices). Until these steps are done the app keeps working on this device only.

## 1. Create the tables (once)
Supabase dashboard → **SQL Editor** → **New query** → paste the whole of
`supabase/migrations/20261125000000_init.sql` → **Run**.
This makes the tables (profiles, notes, highlights, bookmarks, studies, my_plans, user_state, usage_daily, events,
server_records), their row-level security, live updates, and the private `media` storage bucket.

## 2. Sign-in settings
Dashboard → **Authentication**:
- **Sign In / Providers → Allow anonymous sign-ins**: on (everyone starts as a guest).
- **Sign In / Providers → Allow manual linking**: on (a guest can add Google and keep their data).
- **Providers → Google**: on, with a Google OAuth client ID and secret (Google Cloud Console → APIs & Services →
  Credentials → OAuth client ID, type “Web application”; authorised redirect URI = the callback URL Supabase shows).
- **URL Configuration**: Site URL = your live site; Redirect URLs = `http://localhost:5173/**` and your live site `/**`.

## 3. Keys in `.env.local` (never committed)
Dashboard → **Project Settings → API**:
```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<sb_publishable_… key>
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=<sb_secret_… key — server only>
```
Restart `npm run dev` after editing.

## 4. Hosting (later)
`npm run build && npm run build:server && npm start` runs the site and the API from one Node process
(`server/prod.ts`). Any Node host works (Render, Railway, Fly.io, a VPS); set the keys from `.env.local` as
environment variables there. Streaming answers and long voice/picture jobs work because there is no proxy time limit.

## What is stored where
| Table | What | Who can read / write |
|---|---|---|
| profiles | one row per person (guest or Google): joined, last seen | the person |
| notes, highlights, bookmarks, studies, my_plans | one row per item | the person |
| user_state | preferences, reading position, plan progress, practice, open study | the person |
| usage_daily | daily use of the AI, voices and pictures | the person reads; the server writes |
| events | usage analytics (page views, actions; no personal content) | the person adds their own; nobody reads them in the app |
| server_records | the server's daily provider counters | the server only |
| storage: media | made audio and pictures | the server only |

Useful queries for the owner (SQL Editor): `select * from usage_by_day;` and
`select name, count(*) from events where at > now() - interval '7 days' group by 1 order by 2 desc;`

## Voices made ahead of time

People's voices are made once and saved in the `media` bucket (`voice/<hash>.mp3`), so pressing play starts at once.
The dev server saves to the same bucket, so a clip made while you work is the one the live site plays.

```
npm run voices:pregen -- --dry            # what's missing and what it would cost
npm run voices:pregen -- --stories-only   # every person's story (Person of the Day first)
npm run voices:pregen                     # stories, then people saying their own words
```

It stops before using the month's ElevenLabs allowance (keeping 6,000 characters for live use) and can be run again
after the allowance resets to finish the rest. Free-plan budget: all clips together are ~60–80 MB of the 1 GB of
storage; the server keeps recently played clips in memory and browsers keep each clip for a year, which keeps
downloads well inside the 5 GB a month.
