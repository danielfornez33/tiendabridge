import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantBySlug } from "@/lib/tenant";
import { getOrderByNumber } from "@/lib/orders";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  slug: z.string(),
  order_number: z.string(),
  payment_method: z.enum([
    "pago_movil",
    "transferencia",
    "binance",
    "zelle",
    "paypal",
    "zinli",
  ]),
  payment_reference: z.string().min(1),
  proof_file: z.string().optional(), // data URL or public URL already uploaded
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: "Datos inválidos", details: (e as z.ZodError).issues },
      { status: 400 },
    );
  }

  const tenant = await getTenantBySlug(parsed.slug);
  if (!tenant || tenant.status !== "activa") {
    return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
  }

  const order = await getOrderByNumber(tenant.id, parsed.order_number);
  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }
  if (order.status !== "pendiente" && order.status !== "por_verificar") {
    return NextResponse.json(
      { error: "Este pedido ya no admite reporte de pago" },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("orders")
    .update({
      payment_method: parsed.payment_method,
      payment_reference: parsed.payment_reference,
      payment_proof_url: parsed.proof_file ?? order.payment_proof_url,
      status: "por_verificar",
    })
    .eq("id", order.id)
    .eq("tenant_id", tenant.id);

  if (error) {
    return NextResponse.json({ error: "No se pudo actualizar el pedido" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: "por_verificar" });
}
