import Link from "next/link";
import { Plus, Building2 } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge, EmptyState } from "@/components/ui";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FarmaciasPage() {
  const admin = createAdminClient();
  const { data: tenants } = await admin
    .from("tenants")
    .select("*, plans(name, price_monthly_usd)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {tenants?.length ?? 0} farmacias registradas. Las farmacias no pueden auto-registrarse;
          solo el Super Admin las crea y entrega las credenciales.
        </p>
        <Link
          href="/admin/farmacias/nueva"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" /> Nueva farmacia
        </Link>
      </div>

      {!tenants?.length ? (
        <EmptyState
          title="Sin farmacias"
          description="Crea tu primera farmacia para comenzar."
          action={
            <Link
              href="/admin/farmacias/nueva"
              className="inline-flex h-10 items-center rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
            >
              Crear farmacia
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tenants.map((t: any) => (
            <Link key={t.id} href={`/admin/farmacias/${t.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <div className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <Badge
                      className={
                        t.status === "activa"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }
                    >
                      {t.status === "activa" ? "Activa" : "Suspendida"}
                    </Badge>
                  </div>
                  <p className="font-semibold text-slate-900">{t.name}</p>
                  <p className="text-sm text-slate-500">/{t.slug}</p>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-600">{t.plans?.name ?? "Sin plan"}</span>
                    <span className="font-medium text-slate-800">
                      {t.plans ? formatUSD(Number(t.plans.price_monthly_usd)) : "—"}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
