#!/usr/bin/env bash
# scripts/verify-rls.sh
# Validates tenant isolation + public access + secrecy against the local
# dev PostgreSQL instance (port 55433). Runs as anon / authenticated roles.
set -euo pipefail

PSQL="psql -h /tmp/opencode/tbpg -p 55433 -U danielfornez -d postgres -X -q -t -A"
ADMIN='00000000-0000-0000-0000-000000000001'
OWNER_A='00000000-0000-0000-0000-000000000002'
OWNER_B='00000000-0000-0000-0000-000000000003'

run() { # role user_id sql
  local role="$1" uid="$2" sql="$3"
  $PSQL -v ON_ERROR_STOP=1 \
    -c "set role $role; do \$\$ begin perform set_config('request.jwt.claim.sub', '$uid', false); end \$\$; $sql"
}

fail=0
pass() { echo "PASS: $1"; }
bad()  { echo "FAIL: $1"; fail=1; }

echo "== 1. Setup =="
$PSQL <<'SQL' >/dev/null
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'admin@tiendabridge.com'),
  ('00000000-0000-0000-0000-000000000002', 'owner-a@demo.com'),
  ('00000000-0000-0000-0000-000000000003', 'owner-b@demo.com')
on conflict (id) do nothing;
insert into public.profiles (id, tenant_id, role, full_name, email)
values ('00000000-0000-0000-0000-000000000001', null, 'super_admin', 'Super Admin', 'admin@tiendabridge.com')
on conflict (id) do nothing;
insert into public.profiles (id, tenant_id, role, full_name, email)
select '00000000-0000-0000-0000-000000000002', t.id, 'tenant_admin', 'Owner A', 'owner-a@demo.com'
from public.tenants t where t.slug = 'farmacia-demo'
on conflict (id) do nothing;
insert into public.tenants (slug, name, mode, template, rabbit_enabled, rabbit_api_key)
values ('farmacia-b', 'Farmacia B', 'whatsapp', 'deals', true, 'rbd_live_SECRET_B')
on conflict (slug) do nothing;
insert into public.profiles (id, tenant_id, role, full_name, email)
select '00000000-0000-0000-0000-000000000003', t.id, 'tenant_admin', 'Owner B', 'owner-b@demo.com'
from public.tenants t where t.slug = 'farmacia-b'
on conflict (id) do nothing;
insert into public.products (tenant_id, name, slug, base_price_usd, stock, images)
select t.id, 'Producto Secreto B', 'producto-secreto-b', 99.99, 5, '[]'::jsonb
from public.tenants t where t.slug = 'farmacia-b'
on conflict (tenant_id, slug) do nothing;
SQL
echo "OK"

TENANT_A=$($PSQL -c "select id from tenants where slug='farmacia-demo';")
TENANT_B=$($PSQL -c "select id from tenants where slug='farmacia-b';")

echo
echo "== 2. Anonymous (storefront) access =="
n=$(run anon $ADMIN "select count(*) from public.get_public_tenant('farmacia-demo');")
[ "$n" = "1" ] && pass "anon reads public tenant config via RPC" || bad "anon tenant config (got '$n')"

n=$(run anon $ADMIN "select count(*) from products where tenant_id = '$TENANT_A';")
[ "$n" -gt 0 ] && pass "anon reads active products ($n)" || bad "anon products read"

if run anon $ADMIN "select rabbit_api_key from tenants limit 1;" >/dev/null 2>&1; then
  bad "anon could read tenants table directly"
else
  pass "anon CANNOT read tenants table (RPC only)"
fi

n=$(run anon $ADMIN "select count(*) from orders;")
[ "$n" = "0" ] && pass "anon sees no orders" || bad "anon sees orders ($n)"

echo
echo "== 3. Tenant A (owner) context =="
n=$(run authenticated $OWNER_A "select count(*) from products where tenant_id = '$TENANT_A';")
[ "$n" -gt 0 ] && pass "owner A reads own products ($n)" || bad "owner A own products"

n=$(run authenticated $OWNER_A "select count(*) from products where tenant_id = '$TENANT_B';")
[ "$n" = "0" ] && pass "owner A CANNOT see tenant B products" || bad "BREACH: owner A saw B products ($n)"

n=$(run authenticated $OWNER_A "select count(*) from orders where tenant_id = '$TENANT_B';")
[ "$n" = "0" ] && pass "owner A CANNOT see tenant B orders" || bad "BREACH: owner A saw B orders"

if run authenticated $OWNER_A "insert into products (tenant_id, name, slug, base_price_usd, stock) values ('$TENANT_B', 'x', 'x-$(date +%s)', 1, 1);" >/dev/null 2>&1; then
  bad "BREACH: owner A inserted into tenant B"
else
  pass "owner A CANNOT insert into tenant B"
fi

n=$(run authenticated $OWNER_B "select count(*) from products where tenant_id = '$TENANT_B';")
[ "$n" -ge 1 ] && pass "owner B sees own products ($n)" || bad "owner B own products"

echo
echo "== 4. Super admin =="
total=$($PSQL -c "select count(*) from products;")
n=$(run authenticated $ADMIN "select count(*) from products;")
[ "$n" = "$total" ] && pass "super admin sees all products ($n)" || bad "super admin sees $n (expected $total)"

# plans_write_admin policy is gated by is_super_admin()
n=$(run authenticated $ADMIN "update plans set sort = sort where slug='pro' returning 1;")
[ "$n" = "1" ] && pass "super admin can write plans (is_super_admin gate works)" || bad "super admin cannot write plans (got '$n')"

n=$(run authenticated $OWNER_A "update plans set sort = sort where slug='pro' returning 1;")
[ -z "$n" ] && pass "owner A CANNOT write plans (0 rows)" || bad "owner A wrote plans (privilege escalation! $n)"

# super admin's own profile is readable
n=$(run authenticated $ADMIN "select count(*) from profiles where id = '$ADMIN';")
[ "$n" = "1" ] && pass "super admin reads own profile" || bad "super admin profile ($n)"

# owner A cannot read super admin profile
n=$(run authenticated $OWNER_A "select count(*) from profiles where id = '$ADMIN';")
[ "$n" = "0" ] && pass "owner A CANNOT read super admin profile" || bad "owner A read super admin profile"

echo
if [ "$fail" = "0" ]; then
  echo "== RLS VERIFICATION: ALL CHECKS PASSED =="
else
  echo "== RLS VERIFICATION: FAILURES DETECTED =="
  exit 1
fi
