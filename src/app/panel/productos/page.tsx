import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireTenantAdmin } from "@/lib/auth";
import { Card, Badge, Button } from "@/components/ui";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductosPage() {
  const profile = await requireTenantAdmin();
  const admin = createAdminClient();

  const { data: products } = await admin
    .from("products")
    .select("*, categories(name)")
    .eq("tenant_id", profile.tenant_id!)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">Catálogo de productos de tu tienda.</p>
        <Link href="/panel/productos/nuevo">
          <Button>
            <Plus className="h-4 w-4" /> Nuevo producto
          </Button>
        </Link>
      </div>

      {!products?.length ? (
        <Card>
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">
              Aún no tienes productos. Crea el primero para llenar tu catálogo.
            </p>
            <Link href="/panel/productos/nuevo" className="mt-4 inline-block">
              <Button>Crear primer producto</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-slate-100">
            {products.map((p: any) => (
              <li key={p.id}>
                <Link href={`/panel/productos/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} className="h-12 w-12 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-lg">
                      💊
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium text-slate-800">{p.name}</p>
                      {p.is_featured && <Badge className="bg-teal-100 text-teal-800">destacado</Badge>}
                      {!p.is_active && <Badge className="bg-slate-200 text-slate-600">oculto</Badge>}
                    </div>
                    <p className="text-xs text-slate-400">
                      {p.category?.name ?? "Sin categoría"} · stock {p.stock}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-900">{formatUSD(Number(p.base_price_usd))}</span>
                  <Pencil className="h-4 w-4 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
