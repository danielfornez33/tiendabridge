import Link from "next/link";
import { Plus } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, Badge } from "@/components/ui";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PlanesPage() {
  const admin = createAdminClient();
  const { data: plans } = await admin.from("plans").select("*").order("sort", { ascending: true });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Planes que habilitan o bloquean características por farmacia.
        </p>
        <Link
          href="/admin/planes/nuevo"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" /> Nuevo plan
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {plans?.map((p: any) => (
          <Link key={p.id} href={`/admin/planes/${p.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <div className="p-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-lg font-bold text-slate-900">{p.name}</p>
                  {!p.is_active && <Badge className="bg-slate-200 text-slate-600">Inactivo</Badge>}
                </div>
                <p className="text-sm text-slate-500">{p.description}</p>
                <p className="mt-3 text-2xl font-semibold text-slate-900">
                  {formatUSD(Number(p.price_monthly_usd))}
                  <span className="text-sm font-normal text-slate-500">/mes</span>
                </p>
                <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
                  <li>✓ {p.features?.max_products ?? "∞"} productos máx.</li>
                  <li>✓ {p.features?.ecommerce_mode ? "E-commerce completo" : "Solo WhatsApp"}</li>
                  <li>
                    ✓ {Array.isArray(p.features?.templates) ? `${p.features.templates.length} plantillas` : "1 plantilla"}
                  </li>
                  <li>✓ {p.features?.custom_domain ? "Dominio propio" : "Subdominio"}</li>
                  <li>✓ {p.features?.rabbit_delivery ? "Delivery Rabbit" : "Sin delivery"}</li>
                </ul>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
