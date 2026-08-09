import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveTenantSlug } from "@/lib/tenant";
import { ROOT_DOMAIN } from "@/lib/constants";

// Next.js 16 proxy (renamed from middleware).
// Responsibilities:
//  1. Multi-tenant storefront routing: tenant subdomains and custom domains
//     are rewritten to /s/[slug] so the app can render them server-side while
//     preserving the tenant's own URL (whitelabel).
//  2. Admin routes must NOT be served from a tenant domain.
const STORE_FRONT_PREFIX = "/s";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") || "";

  // Static assets / API / internal paths pass through untouched.
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/favicon") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js"
  ) {
    return NextResponse.next();
  }

  // Storefront paths (/s/...) are already routed explicitly.
  if (pathname.startsWith(STORE_FRONT_PREFIX)) {
    return NextResponse.next();
  }

  // Root domain: serve login / admin / dashboard / storefront directly.
  const root = ROOT_DOMAIN;
  const rootHost = root.split(":")[0];
  const isRootHost = host === root || host === `www.${rootHost}` || host === `www.${root}`;

  if (!isRootHost && host) {
    // Tenant subdomain or custom domain -> rewrite to storefront.
    const slug = await resolveTenantSlug(host);
    if (slug) {
      const url = request.nextUrl.clone();
      url.pathname = `${STORE_FRONT_PREFIX}/${slug}${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(url);
    }
    // Unknown host: fall through to root (will 404).
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
