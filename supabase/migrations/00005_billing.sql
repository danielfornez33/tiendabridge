-- 00005_billing.sql
-- Subscriptions (SaaS billing) used for super-admin revenue metrics.

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  period_start date not null,
  period_end date not null,
  amount_usd numeric(12,2) not null default 0,
  status public.subscription_status not null default 'activa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_tenant_id_idx on public.subscriptions(tenant_id);
create index if not exists subscriptions_period_idx on public.subscriptions(period_start, period_end);
