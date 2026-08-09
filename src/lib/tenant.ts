import { createAdminClient } from "@/lib/supabase/admin";
import { ROOT_DOMAIN } from "@/lib/constants";
import type { PublicTenant, Tenant } from "@/lib/types";

export interface TenantResolution {
  slug: string;
  host: string;
  source: "subdomain" | "custom" | "param" | "root";
}

// Cache of custom-domain -> slug lookups (in-memory, process-scoped).
const customDomainCache = new Map<string, { slug: string; at: number }>();
const CUSTOM_DOMAIN_TTL = 10 * 60 * 1000;

export function rootDomain() {
  const root = ROOT_DOMAIN;
  if (root.includes(":")) return root;
  return root;
}

export function resolveTenantHost(host: string): string | null {
  const root = rootDomain();
  if (!host) return null;
  const h = host.toLowerCase();

  if (h === root || h === `www.${root}`) return null;

  // Subdomain of the root domain: {slug}.{root}
  const rootHost = root.split(":")[0];
  if (h.endsWith(`.${rootHost}`)) {
    const slug = h.replace(`.${rootHost}`, "");
    if (slug && slug !== "www" && !slug.includes(".")) return slug;
  }
  return null;
}

async function lookupCustomDomain(domain: string): Promise<string | null> {
  const cached = customDomainCache.get(domain);
  if (cached && Date.now() - cached.at < CUSTOM_DOMAIN_TTL) return cached.slug;

  const { data } = await createAdminClient().rpc("get_slug_by_domain", {
    p_domain: domain,
  });
  const slug = (data as string | null) ?? null;
  if (slug) customDomainCache.set(domain, { slug, at: Date.now() });
  return slug;
}

export async function resolveTenantSlug(
  host: string,
  searchParams?: Record<string, string | string[] | undefined>,
): Promise<string | null> {
  const sub = resolveTenantHost(host);
  if (sub) return sub;

  // Dev override: ?tienda=farmacia-demo
  if (searchParams) {
    const p = searchParams["tienda"];
    const slug = Array.isArray(p) ? p[0] : p;
    if (slug && slug !== "undefined") return slug;
  }

  // Custom domain
  const root = rootDomain();
  const rootHost = root.split(":")[0];
  if (host && host !== root && host !== `www.${rootHost}`) {
    return lookupCustomDomain(host.toLowerCase().replace(/^www\./, ""));
  }
  return null;
}

export async function getPublicTenantBySlug(slug: string): Promise<PublicTenant | null> {
  const { data } = await createAdminClient().rpc("get_public_tenant", {
    p_slug: slug,
  });
  if (Array.isArray(data) && data.length > 0) return data[0] as PublicTenant;
  if (data && !Array.isArray(data)) return data as PublicTenant;
  return null;
}

export async function getTenantById(id: string): Promise<Tenant | null> {
  const { data } = await createAdminClient()
    .from("tenants")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as Tenant | null) ?? null;
}

export async function getTenantBySlug(slug: string): Promise<Tenant | null> {
  const { data } = await createAdminClient()
    .from("tenants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  return (data as Tenant | null) ?? null;
}

export interface StorefrontData {
  tenant: PublicTenant;
  categories: any[];
  products: any[];
}

export async function getStorefrontData(slug: string): Promise<StorefrontData | null> {
  const tenant = await getPublicTenantBySlug(slug);
  if (!tenant || tenant.status !== "activa") return null;

  const admin = createAdminClient();
  const [catsRes, prodsRes] = await Promise.all([
    admin
      .from("categories")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .order("sort", { ascending: true }),
    admin
      .from("products")
      .select("*, product_variants(*)")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
  ]);

  return {
    tenant,
    categories: catsRes.data ?? [],
    products: prodsRes.data ?? [],
  };
}

export async function getStorefrontProduct(slug: string, productSlug: string) {
  const tenant = await getPublicTenantBySlug(slug);
  if (!tenant || tenant.status !== "activa") return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("products")
    .select("*, categories(name), product_variants(*)")
    .eq("tenant_id", tenant.id)
    .eq("slug", productSlug)
    .eq("is_active", true)
    .maybeSingle();
  return { tenant, product: data };
}
