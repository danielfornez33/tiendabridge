import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = createAdminClient();

  const [tenantsRes, ordersRes, plansRes, signupsRes] = await Promise.all([
    admin.from("tenants").select("id, status, created_at, plan_id"),
    admin.from("orders").select("id, total_usd, status, created_at, tenant_id").gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString()),
    admin.from("plans").select("id, name, price_monthly_usd"),
    admin.from("tenants").select("id, created_at").gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
  ]);

  const tenants = tenantsRes.data ?? [];
  const orders = ordersRes.data ?? [];
  const plans = plansRes.data ?? [];
  const signups = signupsRes.data ?? [];

  const active = tenants.filter((t: any) => t.status === "activa").length;
  const revenue = orders
    .filter((o: any) => !["cancelada", "rechazada"].includes(o.status))
    .reduce((s: number, o: any) => s + Number(o.total_usd ?? 0), 0);

  const mrr = tenants
    .filter((t: any) => t.status === "activa")
    .reduce((s: number, t: any) => {
      const plan = plans.find((p: any) => p.id === t.plan_id);
      return s + (plan ? Number(plan.price_monthly_usd ?? 0) : 0);
    }, 0);

  const perStatus = (["activa", "suspended", "demo"] as const).map((s) => ({
    status: s,
    count: tenants.filter((t: any) => t.status === s).length,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="p-5">
            <p className="text-sm text-slate-500">Farmacias activas</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{active}</p>
            <p className="mt-1 text-xs text-slate-400">
              +{signups.length} nuevas esta semana
            </p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <p className="text-sm text-slate-500">MRR estimado</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{formatUSD(mrr)}</p>
            <p className="mt-1 text-xs text-slate-400">mensual recurrente</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <p className="text-sm text-slate-500">Pedidos (30 días)</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{orders.length}</p>
            <p className="mt-1 text-xs text-slate-400">{formatUSD(revenue)} en ventas</p>
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <p className="text-sm text-slate-500">Tenants totales</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{tenants.length}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {perStatus.map((p) => (
                <Badge key={p.status} className="bg-slate-100 text-slate-600">
                  {p.status}: {p.count}
                </Badge>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="border-b border-slate-100 px-5 py-3">
            <p className="font-semibold text-slate-900">Pedidos recientes</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {orders.length === 0 && (
              <li className="px-5 py-6 text-center text-sm text-slate-500">Sin pedidos aún.</li>
            )}
            {orders.slice(0, 6).map((o: any) => (
              <li key={o.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-800">
                    {formatUSD(Number(o.total_usd ?? 0))}
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(o.created_at).toLocaleDateString("es", {
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
                <Badge
                  className={
                    o.status === "completada"
                      ? "bg-emerald-100 text-emerald-800"
                      : o.status === "cancelada"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                  }
                >
                  {o.status}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="border-b border-slate-100 px-5 py-3">
            <p className="font-semibold text-slate-900">Últimas farmacias</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {tenants.length === 0 && (
              <li className="px-5 py-6 text-center text-sm text-slate-500">
                Crea la primera farmacia desde “Farmacias”.
              </li>
            )}
            {[...tenants]
              .sort((a: any, b: any) => (b.created_at > a.created_at ? 1 : -1))
              .slice(0, 6)
              .map((t: any) => (
                <li key={t.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{t.name}</p>
                    <p className="text-xs text-slate-400">{t.slug}</p>
                  </div>
                  <Badge className="bg-slate-100 text-slate-600">{t.status}</Badge>
                </li>
              ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
