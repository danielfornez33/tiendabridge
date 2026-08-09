import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireTenantAdmin } from "@/lib/auth";
import { Card, Badge, StatCard } from "@/components/ui";
import { Package, ClipboardList, Eye, Settings } from "lucide-react";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PanelOverviewPage() {
  const profile = await requireTenantAdmin();
  const admin = createAdminClient();

  const [tenantRes, productsRes, ordersRes] = await Promise.all([
    admin.from("tenants").select("name, slug, status, template, plan_id, rabbit_enabled").eq("id", profile.tenant_id!).maybeSingle(),
    admin.from("products").select("id").eq("tenant_id", profile.tenant_id!),
    admin.from("orders")
      .select("id, total_usd, status, created_at")
      .eq("tenant_id", profile.tenant_id!)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const tenant = tenantRes.data;
  const productCount = productsRes.data?.length ?? 0;
  const orders = ordersRes.data ?? [];

  const pending = orders.filter((o: any) => o.status === "pendiente" || o.status === "por_verificar").length;
  const revenue = orders
    .filter((o: any) => ["pagado", "despachado"].includes(o.status))
    .reduce((s: number, o: any) => s + Number(o.total_usd ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Productos" value={productCount} icon={<Package className="h-5 w-5" />} />
        <StatCard label="Pedidos por atender" value={pending} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Ventas (pagadas)" value={formatUSD(revenue)} icon={<Eye className="h-5 w-5" />} />
      </div>

      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <p className="font-semibold text-slate-900">Tienda pública</p>
        </div>
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-sm font-medium text-slate-800">URL de tu tienda</p>
                <p className="text-sm text-slate-500">
                  {tenant?.slug}.{process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={tenant?.rabbit_enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}>
                Rabbit {tenant?.rabbit_enabled ? "activado" : "desactivado"}
              </Badge>
              <Badge className="bg-slate-100 text-slate-600">Plantilla: {tenant?.template}</Badge>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Link
              href={`/${tenant?.slug}`}
              target="_blank"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
            >
              <Eye className="h-4 w-4" /> Ver tienda
            </Link>
            <Link
              href="/panel/configuracion"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-4 w-4" /> Configurar
            </Link>
          </div>
        </div>
      </Card>

      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <p className="font-semibold text-slate-900">Pedidos recientes</p>
        </div>
        {orders.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            Aún no hay pedidos. Comparte tu tienda para recibir el primero.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {orders.slice(0, 8).map((o: any) => (
              <li key={o.id}>
                <Link
                  href={`/panel/pedidos/${o.id}`}
                  className="flex items-center justify-between px-5 py-3 text-sm hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-800">#{o.order_number ?? o.id.slice(0, 8)}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(o.created_at).toLocaleString("es", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-slate-800">{formatUSD(Number(o.total_usd ?? 0))}</span>
                    <Badge
                      className={
                        o.status === "cancelado"
                          ? "bg-red-100 text-red-700"
                          : o.status === "pagado" || o.status === "despachado"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                      }
                    >
                      {o.status}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
