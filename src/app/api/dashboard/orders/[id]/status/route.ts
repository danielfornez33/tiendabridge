import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { rabbitCreateOrder } from "@/lib/rabbit";
import { getTenantById } from "@/lib/tenant";

const statusSchema = z.object({
  status: z.enum(["pendiente", "por_verificar", "pagado", "despachado", "cancelado"]),
});

// Allowed transitions (tenant flow).
const ALLOWED: Record<string, string[]> = {
  pendiente: ["por_verificar", "pagado", "cancelado"],
  por_verificar: ["pagado", "cancelado"],
  pagado: ["despachado", "cancelado"],
  despachado: ["cancelado"],
  cancelado: [],
};

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  let parsed;
  try {
    parsed = statusSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id)
    .maybeSingle();

  if (!order) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

  if (!ALLOWED[order.status]?.includes(parsed.status)) {
    return NextResponse.json(
      { error: `No se puede pasar de "${order.status}" a "${parsed.status}"` },
      { status: 400 },
    );
  }

  // If marking paid and delivery requested + rabbit enabled, create the delivery.
  let deliveryStatus: string | null = null;
  let rabbitOrderNumber: string | null = order.rabbit_order_number ?? null;
  let rabbitOrderId: string | null = order.rabbit_order_id ?? null;
  let trackingUrl: string | null = order.tracking_url ?? null;

  const wantsDelivery = order.delivery_details?.delivery_method === "delivery";

  if (parsed.status === "pagado" && wantsDelivery && !order.rabbit_order_number) {
    const tenant = await getTenantById(auth.tenant_id!);
    if (tenant?.rabbit_enabled) {
      const res = await rabbitCreateOrder({
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        orderNumber: order.order_number,
        delivery_address: order.customer_address ?? "",
        delivery_lat: (order.delivery_details?.lat as number | undefined) ?? null,
        delivery_lng: (order.delivery_details?.lng as number | undefined) ?? null,
        recipient_name: order.customer_name,
        recipient_phone: order.customer_phone,
        delivery_instructions: order.customer_notes ?? undefined,
        vehicle_type: (order.delivery_details?.vehicle_type as string) || "motorcycle",
        payment_method: tenant.rabbit_credit_center ? "credit_center" : "cash",
      });
      if (res?.order_number) {
        rabbitOrderNumber = res.order_number;
        rabbitOrderId = res.order_id ?? null;
        trackingUrl = res.tracking_url ?? null;
        deliveryStatus = "buscando";
      }
    }
  }

  const { data, error } = await admin
    .from("orders")
    .update({
      status: parsed.status,
      ...(deliveryStatus ? { delivery_status: deliveryStatus } : {}),
      ...(rabbitOrderNumber ? { rabbit_order_number: rabbitOrderNumber } : {}),
      ...(rabbitOrderId ? { rabbit_order_id: rabbitOrderId } : {}),
      ...(trackingUrl ? { tracking_url: trackingUrl } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .eq("tenant_id", auth.tenant_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });

  return NextResponse.json({
    ok: true,
    order: data,
    delivery_created: !!rabbitOrderNumber && rabbitOrderNumber !== order.rabbit_order_number,
    rabbit_error: !rabbitOrderNumber && wantsDelivery && parsed.status === "pagado" ? "No se pudo crear el envío con Rabbit" : null,
  });
}
