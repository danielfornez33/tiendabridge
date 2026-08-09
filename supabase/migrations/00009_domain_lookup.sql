-- 00009_domain_lookup.sql
-- Public RPC used by the edge proxy to resolve custom domains to tenant slugs
-- without exposing the domains/tenants tables.

create or replace function public.get_slug_by_domain(p_domain text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select t.slug
  from public.domains d
  join public.tenants t on t.id = d.tenant_id
  where d.domain = lower(p_domain)
    and d.verified = true
    and t.status = 'activa'
  limit 1;
$$;
