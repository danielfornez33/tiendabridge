import { redirect } from "next/navigation";
import { Store, Building2, CreditCard, Globe, LayoutDashboard } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { PanelShell } from "@/components/panel-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReactNode } from "react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireSuperAdmin();

  const admin = createAdminClient();
  const { data: tenant } = await admin.from("tenants").select("name").eq("slug", "tiendabridge").maybeSingle();

  return (
    <PanelShell
      brand={
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Store className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900">TiendaBridge</p>
            <p className="text-xs text-slate-500">Super Admin</p>
          </div>
        </div>
      }
      title="Panel Super Admin"
      nav={[
        { href: "/admin", label: "Métricas", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/admin/farmacias", label: "Farmacias", icon: <Building2 className="h-4 w-4" /> },
        { href: "/admin/planes", label: "Planes", icon: <CreditCard className="h-4 w-4" /> },
        { href: "/admin/dominios", label: "Dominios", icon: <Globe className="h-4 w-4" /> },
      ]}
    >
      {children}
    </PanelShell>
  );
}
