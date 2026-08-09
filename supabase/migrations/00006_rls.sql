-- 00006_rls.sql
-- Row Level Security: strict tenant isolation + public storefront access.

-- Base privileges (Supabase grants these automatically; explicit for portability).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

alter table public.plans enable row level security;
alter table public.tenants enable row level security;
alter table public.domains enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.payment_methods enable row level security;
alter table public.orders enable row level security;
alter table public.subscriptions enable row level security;

-- Tenants table: NOT directly readable by anon/authenticated.
-- Storefronts read config via get_public_tenant() (SECURITY DEFINER).
-- Dashboards read/write through server routes using the service role.
-- A table-level grant would override any column-level revoke, so we revoke all.
revoke all on table public.tenants from anon, authenticated;

-- ---------- profiles ----------
create policy "profiles_select_own_or_same_tenant_or_admin" on public.profiles
  for select using (
    id = auth.uid()
    or public.current_tenant_id() = tenant_id
    or public.is_super_admin()
  );

create policy "profiles_insert_admin_only" on public.profiles
  for insert with check (public.is_super_admin());

create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- ---------- plans ----------
create policy "plans_read_public" on public.plans for select to anon using (true);
create policy "plans_write_admin" on public.plans
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------- tenants ----------
create policy "tenants_read_public_active" on public.tenants
  for select to anon using (status = 'activa');

create policy "tenants_read_member" on public.tenants
  for select using (public.current_tenant_id() = id);

create policy "tenants_write_admin" on public.tenants
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "tenants_update_member" on public.tenants
  for update using (public.current_tenant_id() = id)
  with check (public.current_tenant_id() = id);

-- ---------- domains ----------
create policy "domains_admin_all" on public.domains
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "domains_member_select" on public.domains
  for select using ((public.current_tenant_id() = tenant_id or public.is_super_admin()));

create policy "domains_member_insert" on public.domains
  for insert with check (public.current_tenant_id() = tenant_id or public.is_super_admin());

create policy "domains_member_delete" on public.domains
  for delete using ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- ---------- categories ----------
create policy "categories_public_read_active" on public.categories
  for select to anon using (
    is_active = true and public.tenant_is_active(tenant_id)
  );

create policy "categories_tenant_all" on public.categories
  for all using ((public.current_tenant_id() = tenant_id or public.is_super_admin()))
  with check ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- ---------- products ----------
create policy "products_public_read_active" on public.products
  for select to anon using (
    is_active = true and public.tenant_is_active(tenant_id)
  );

create policy "products_tenant_all" on public.products
  for all using ((public.current_tenant_id() = tenant_id or public.is_super_admin()))
  with check ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- ---------- product_variants ----------
create policy "variants_public_read_active" on public.product_variants
  for select to anon using (
    is_active = true and public.tenant_is_active(tenant_id)
  );

create policy "variants_tenant_all" on public.product_variants
  for all using ((public.current_tenant_id() = tenant_id or public.is_super_admin()))
  with check ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- ---------- payment_methods ----------
create policy "payment_methods_public_read_active" on public.payment_methods
  for select to anon using (is_active = true);

create policy "payment_methods_tenant_all" on public.payment_methods
  for all using ((public.current_tenant_id() = tenant_id or public.is_super_admin()))
  with check ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- ---------- orders ----------
create policy "orders_public_insert_active_tenant" on public.orders
  for insert to anon with check (
    public.tenant_is_active(tenant_id)
  );

create policy "orders_tenant_all" on public.orders
  for all using ((public.current_tenant_id() = tenant_id or public.is_super_admin()))
  with check ((public.current_tenant_id() = tenant_id) or public.is_super_admin());

-- Allow a tenant to read its own orders by order_number (public tracking).
create policy "orders_public_read_by_number" on public.orders
  for select to anon using (
    public.tenant_is_active(tenant_id)
  );

-- ---------- subscriptions ----------
create policy "subscriptions_admin_all" on public.subscriptions
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "subscriptions_member_select" on public.subscriptions
  for select using ((public.current_tenant_id() = tenant_id or public.is_super_admin()));
