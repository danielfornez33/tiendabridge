"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type TemplateId = "minimal" | "corporate" | "deals" | "appmobile" | "catalog";

// Per-template layout tweaks applied on the shell and cards.
export const TEMPLATE_STYLES: Record<
  TemplateId,
  { shell: string; header: string; grid: string; card: string; banner?: string }
> = {
  minimal: {
    shell: "bg-white",
    header: "border-b border-slate-100 bg-white",
    grid: "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4",
    card: "rounded-xl border border-slate-200 bg-white",
  },
  corporate: {
    shell: "bg-slate-50",
    header: "border-b-2 border-slate-900 bg-white",
    grid: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5",
    card: "rounded-sm border border-slate-200 bg-white",
  },
  deals: {
    shell: "bg-amber-50",
    header: "border-b-4 border-amber-400 bg-white",
    grid: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
    card: "rounded-2xl border-2 border-amber-200 bg-white",
    banner: "block",
  },
  appmobile: {
    shell: "bg-slate-100 pb-20",
    header: "border-b border-slate-200 bg-white",
    grid: "grid grid-cols-2 gap-3",
    card: "rounded-2xl border border-slate-200 bg-white",
  },
  catalog: {
    shell: "bg-white",
    header: "border-b border-slate-100 bg-white",
    grid: "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4",
    card: "rounded-none border-b border-slate-100 bg-white",
  },
};

export function StoreShell({
  template,
  children,
}: {
  template: TemplateId;
  children: ReactNode;
}) {
  const t = TEMPLATE_STYLES[template];
  return <div className={cn("min-h-screen", t.shell)}>{children}</div>;
}

export function StoreHeader({
  template,
  tenant,
  cartCount,
  activeCategory,
}: {
  template: TemplateId;
  tenant: { slug: string; name: string; logo_url?: string | null; cover_color?: string };
  cartCount: number;
  activeCategory?: string;
}) {
  const t = TEMPLATE_STYLES[template];
  const base = "/s/" + tenant.slug;

  return (
    <header
      className={cn("sticky top-0 z-40", t.header)}
      style={template === "corporate" ? { backgroundColor: tenant.cover_color || "#0f766e" } : undefined}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href={base} className="flex items-center gap-2">
          {tenant.logo_url ? (
            <img src={tenant.logo_url} alt={tenant.name} className="h-9 w-9 rounded-lg object-cover" />
          ) : (
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: tenant.cover_color || "#0f766e" }}
            >
              {tenant.name.slice(0, 1)}
            </div>
          )}
          <span
            className={cn(
              "font-bold",
              template === "corporate" ? "text-white" : "text-slate-900",
            )}
          >
            {tenant.name}
          </span>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <Link
            href={base}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap",
              activeCategory === undefined
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-900",
            )}
          >
            Inicio
          </Link>
        </nav>

        <Link
          href={`${base}/carrito`}
          className={cn(
            "relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium",
            template === "corporate" ? "text-white" : "text-slate-700",
          )}
        >
          Carrito
          {cartCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold text-white"
              style={{ backgroundColor: tenant.cover_color || "#0f766e" }}
            >
              {cartCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}

export function TemplateBanner({
  template,
  tenant,
}: {
  template: TemplateId;
  tenant: { name: string; description?: string | null; cover_color?: string };
}) {
  if (template === "minimal" || template === "catalog") {
    return (
      <div
        className="mx-auto mb-6 max-w-6xl px-4"
        style={{ color: tenant.cover_color || "#0f766e" }}
      >
        <h1 className="text-2xl font-bold sm:text-3xl">{tenant.name}</h1>
        {tenant.description && <p className="mt-1 text-slate-500">{tenant.description}</p>}
      </div>
    );
  }
  return (
    <div
      className="mb-6 px-4 py-10 text-center text-white"
      style={{ backgroundColor: tenant.cover_color || "#0f766e" }}
    >
      <h1 className="text-2xl font-bold sm:text-3xl">{tenant.name}</h1>
      {tenant.description && <p className="mx-auto mt-1 max-w-xl text-white/80">{tenant.description}</p>}
    </div>
  );
}
