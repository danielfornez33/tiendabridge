-- 00004_orders.sql
-- Payment methods, orders and order items.

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  type public.payment_type not null,
  label text not null,
  details jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  unique (tenant_id, type)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  customer_notes text,
  items jsonb not null default '[]'::jsonb,
  subtotal_usd numeric(12,2) not null default 0,
  delivery_fee_usd numeric(12,2) not null default 0,
  total_usd numeric(12,2) not null default 0,
  rate_value numeric(14,6),
  rate_source public.rate_source,
  total_ved numeric(14,2),
  payment_method public.payment_type,
  payment_reference text,
  payment_proof_url text,
  status public.order_status not null default 'pendiente',
  delivery_status public.delivery_status,
  delivery_details jsonb not null default '{}'::jsonb,
  rabbit_order_number text,
  rabbit_order_id text,
  tracking_url text,
  source text not null default 'storefront',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, order_number)
);

create index if not exists payment_methods_tenant_id_idx on public.payment_methods(tenant_id);
create index if not exists orders_tenant_id_idx on public.orders(tenant_id);
create index if not exists orders_tenant_created_idx on public.orders(tenant_id, created_at desc);
create index if not exists orders_status_idx on public.orders(tenant_id, status);
