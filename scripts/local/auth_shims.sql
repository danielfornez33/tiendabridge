-- scripts/local/auth_shims.sql
-- Dev-only shims replicating Supabase's auth schema so migrations + RLS
-- can be validated against a plain PostgreSQL instance. NOT for production.

create schema if not exists auth;
create schema if not exists storage;

-- Supabase default roles
do $$ begin
  create role anon;
exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated;
exception when duplicate_object then null; end $$;
do $$ begin
  create role service_role;
exception when duplicate_object then null; end $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant all on schema public to service_role;

create table if not exists auth.users (
  id uuid primary key,
  email text unique,
  encrypted_password text,
  created_at timestamptz not null default now()
);

-- Simulates auth.uid() reading the JWT sub claim.
-- Tests set it via: set_config('request.jwt.claim.sub', '<user-id>', false);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

-- storage schema shim (only what 00007 references)
create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null,
  owner uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_accessed_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

-- storage.foldername helper (returns path array)
create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select string_to_array(name, '/')
$$;
