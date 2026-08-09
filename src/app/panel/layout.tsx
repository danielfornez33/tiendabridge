import { redirect } from "next/navigation";
import {
  Store,
  Package,
  FolderTree,
  ClipboardList,
  CreditCard,
  Truck,
  Settings,
  LayoutDashboard,
} from "lucide-react";
import { requireTenantAdmin } from "@/lib/auth";
import { PanelShell } from "@/components/panel-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReactNode } from "react";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const profile = await requireTenantAdmin();

  const admin = createAdminClient();
  const { data: tenant } = await admin
    .from("tenants")
    .select("name")
    .eq("id", profile.tenant_id)
    .maybeSingle();

  return (
    <PanelShell
      brand={
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Store className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900">{tenant?.name ?? "Mi Farmacia"}</p>
            <p className="text-xs text-slate-500">Panel</p>
          </div>
        </div>
      }
      title={tenant?.name ?? "Panel"}
      nav={[
        { href: "/panel", label: "Resumen", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/panel/productos", label: "Productos", icon: <Package className="h-4 w-4" /> },
        { href: "/panel/categorias", label: "Categorías", icon: <FolderTree className="h-4 w-4" /> },
        { href: "/panel/pedidos", label: "Pedidos", icon: <ClipboardList className="h-4 w-4" /> },
        { href: "/panel/metodos-pago", label: "Métodos de pago", icon: <CreditCard className="h-4 w-4" /> },
        { href: "/panel/rabbit", label: "Rabbit Delivery", icon: <Truck className="h-4 w-4" /> },
        { href: "/panel/configuracion", label: "Configuración", icon: <Settings className="h-4 w-4" /> },
      ]}
    >
      {children}
    </PanelShell>
  );
}
