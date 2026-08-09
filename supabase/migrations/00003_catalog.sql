-- 00003_catalog.sql
-- Categories (with self-reference for subcategories), products and variants.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  parent_id uuid references public.categories(id) on delete cascade,
  name text not null,
  slug text not null,
  image_url text,
  sort integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null,
  description text,
  base_price_usd numeric(12,2) not null check (base_price_usd >= 0),
  compare_at_price_usd numeric(12,2),
  stock integer not null default 0 check (stock >= 0),
  sku text,
  images jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  upsell_product_id uuid references public.products(id) on delete set null,
  cross_sell_product_id uuid references public.products(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  attributes jsonb not null default '{}'::jsonb,
  price_usd numeric(12,2) not null check (price_usd >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists categories_tenant_id_idx on public.categories(tenant_id);
create index if not exists categories_parent_id_idx on public.categories(parent_id);
create index if not exists products_tenant_id_idx on public.products(tenant_id);
create index if not exists products_category_id_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(tenant_id, is_active);
create index if not exists product_variants_tenant_id_idx on public.product_variants(tenant_id);
create index if not exists product_variants_product_id_idx on public.product_variants(product_id);
