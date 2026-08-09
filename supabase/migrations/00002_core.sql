-- 00002_core.sql
-- Plans, tenants, domains and profiles.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  price_monthly_usd numeric(12,2) not null default 0,
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  plan_id uuid references public.plans(id) on delete set null,
  mode public.tenant_mode not null default 'whatsapp',
  template text not null default 'minimal',
  rate_source public.rate_source not null default 'bcv_usd',
  whatsapp_number text,
  logo_url text,
  cover_color text not null default '#0f766e',
  currency_symbol text not null default 'Bs',
  address text,
  payment_instructions text,
  rabbit_enabled boolean not null default false,
  rabbit_api_key text,
  rabbit_webhook_secret text,
  rabbit_credit_center boolean not null default true,
  status text not null default 'activa' check (status in ('activa', 'suspendida')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  domain text unique not null,
  type text not null default 'subdomain' check (type in ('subdomain', 'custom')),
  is_primary boolean not null default false,
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete set null,
  role text not null default 'tenant_admin' check (role in ('super_admin', 'tenant_admin')),
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tenants_plan_id_idx on public.tenants(plan_id);
create index if not exists domains_tenant_id_idx on public.domains(tenant_id);
create index if not exists profiles_tenant_id_idx on public.profiles(tenant_id);

-- ---------- Security helpers ----------

-- Returns the tenant of the current authenticated user (or null).
-- SECURITY DEFINER + search_path locked to avoid recursion through RLS.
create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$;

-- Used by RLS policies to check tenant status without exposing the tenants
-- table to anon/authenticated clients.
create or replace function public.tenant_is_active(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tenants where id = p_tenant_id and status = 'activa'
  );
$$;

-- Public tenant configuration exposed to storefronts (no secrets).
create or replace function public.get_public_tenant(p_slug text)
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  mode public.tenant_mode,
  template text,
  rate_source public.rate_source,
  whatsapp_number text,
  logo_url text,
  cover_color text,
  currency_symbol text,
  address text,
  payment_instructions text,
  rabbit_enabled boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    t.id, t.slug, t.name, t.description, t.mode, t.template, t.rate_source,
    t.whatsapp_number, t.logo_url, t.cover_color, t.currency_symbol,
    t.address, t.payment_instructions, t.rabbit_enabled
  from public.tenants t
  where t.slug = p_slug and t.status = 'activa';
$$;
