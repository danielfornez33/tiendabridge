"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Home, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import {
  StoreShell,
  StoreHeader,
  type TemplateId,
} from "@/components/storefront/templates";

export interface StoreTenantClient {
  slug: string;
  name: string;
  logo_url?: string | null;
  cover_color?: string;
  description?: string | null;
  whatsapp_number?: string | null;
}

export function StoreLayoutClient({
  tenant,
  template,
  categories,
  children,
}: {
  tenant: StoreTenantClient;
  template: TemplateId;
  categories: { id: string; name: string; slug: string; image_url?: string | null }[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const count = useCart((s) => s.count());
  const base = `/s/${tenant.slug}`;

  const activeCategory = (() => {
    const m = pathname.match(/\/categoria\/([^/]+)/);
    return m ? m[1] : undefined;
  })();

  const whatsappLink = tenant.whatsapp_number
    ? `https://wa.me/${tenant.whatsapp_number.replace(/\D/g, "")}`
    : null;

  return (
    <StoreShell template={template}>
      <StoreHeader
        template={template}
        tenant={tenant}
        cartCount={count}
        activeCategory={activeCategory}
      />

      {template === "appmobile" && (
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            <Link
              href={base}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                activeCategory === undefined
                  ? "text-white"
                  : "bg-white text-slate-600",
              )}
              style={activeCategory === undefined ? { backgroundColor: tenant.cover_color || "#0f766e" } : undefined}
            >
              Todos
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`${base}/categoria/${c.slug}`}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap",
                  activeCategory === c.slug ? "text-white" : "bg-white text-slate-600",
                )}
                style={activeCategory === c.slug ? { backgroundColor: tenant.cover_color || "#0f766e" } : undefined}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <p className="text-sm font-medium text-slate-700">{tenant.name}</p>
          {whatsappLink && (
            <a href={whatsappLink} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-sm text-teal-700">
              <Phone className="h-3.5 w-3.5" /> {tenant.whatsapp_number}
            </a>
          )}
          <p className="mt-2 text-xs text-slate-400">Powered by TiendaBridge</p>
        </div>
      </footer>

      {template === "appmobile" && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-md items-stretch justify-around">
            <Link href={base} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-slate-500">
              <Home className="h-5 w-5" />
              <span className="text-[10px] font-medium">Inicio</span>
            </Link>
            <Link href={`${base}/carrito`} className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-slate-500">
              <ShoppingCart className="h-5 w-5" />
              <span className="text-[10px] font-medium">Carrito</span>
              {count > 0 && (
                <span className="absolute right-1/2 top-0 mr-[-14px] flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </nav>
      )}
    </StoreShell>
  );
}
