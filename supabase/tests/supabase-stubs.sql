-- Minimal stand-ins for what Supabase provides, so the migrations can be tested on a plain local PostgreSQL
-- (scripts/db-test.mjs). Never run against the real project.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, is_anonymous boolean, raw_user_meta_data jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean);
create publication supabase_realtime;
