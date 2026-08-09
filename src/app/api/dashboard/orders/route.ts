import { NextResponse } from "next/server";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const VALID_STATUS = ["pendiente", "por_verificar", "pagado", "despachado", "cancelado"];

export async function GET(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.trim();

  let query = createAdminClient()
    .from("orders")
    .select("*")
    .eq("tenant_id", auth.tenant_id)
    .order("created_at", { ascending: false })
    .limit(200);

  if (status && VALID_STATUS.includes(status)) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Error" }, { status: 500 });

  let orders = data ?? [];
  if (q) {
    const needle = q.toLowerCase();
    orders = orders.filter(
      (o: any) =>
        o.order_number?.toLowerCase().includes(needle) ||
        o.customer_name?.toLowerCase().includes(needle) ||
        o.customer_phone?.includes(needle),
    );
  }

  return NextResponse.json(orders);
}
