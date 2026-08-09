import { NextResponse } from "next/server";
import { getTenantBySlug } from "@/lib/tenant";
import { getOrderByNumber } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string; orderNumber: string }> },
) {
  const { slug, orderNumber } = await ctx.params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });

  const order = await getOrderByNumber(tenant.id, orderNumber);
  if (!order) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

  return NextResponse.json({
    order_number: order.order_number,
    status: order.status,
    delivery_status: order.delivery_status,
    total_usd: order.total_usd,
    total_ved: order.total_ved,
    rate_value: order.rate_value,
    rate_source: order.rate_source,
    payment_method: order.payment_method,
    payment_reference: order.payment_reference,
    payment_proof_url: order.payment_proof_url,
    tracking_url: order.tracking_url,
    rabbit_order_number: order.rabbit_order_number,
    customer_name: order.customer_name,
    items: order.items,
    created_at: order.created_at,
    updated_at: order.updated_at,
  });
}
