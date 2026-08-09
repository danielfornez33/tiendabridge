import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantBySlug } from "@/lib/tenant";
import { createOrder } from "@/lib/orders";
import { getRates, getRateForSource } from "@/lib/rates";

const itemSchema = z.object({
  product_id: z.string().uuid(),
  variant_id: z.string().uuid().optional().nullable(),
  name: z.string(),
  variant_name: z.string().optional().nullable(),
  price_usd: z.number().min(0),
  qty: z.number().int().min(1),
  image: z.string().optional().nullable(),
});

const bodySchema = z.object({
  slug: z.string(),
  items: z.array(itemSchema).min(1),
  customer_name: z.string().min(2),
  customer_phone: z.string().min(6),
  customer_address: z.string().optional().nullable(),
  customer_notes: z.string().optional().nullable(),
  delivery_method: z.enum(["pickup", "delivery"]).default("pickup"),
  delivery_fee_usd: z.number().min(0).default(0),
  delivery_details: z.record(z.string(), z.any()).optional().default({}),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: "Datos de pedido inválidos", details: (e as z.ZodError).issues },
      { status: 400 },
    );
  }

  const tenant = await getTenantBySlug(parsed.slug);
  if (!tenant || tenant.status !== "activa") {
    return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
  }

  // Server-side total computation (never trust the client).
  const subtotal = parsed.items.reduce((acc, it) => acc + it.price_usd * it.qty, 0);

  // Verify quoted delivery fee only when the tenant has Rabbit enabled.
  let deliveryFee = 0;
  if (parsed.delivery_method === "delivery") {
    if (!tenant.rabbit_enabled) {
      return NextResponse.json({ error: "Delivery no disponible" }, { status: 400 });
    }
    const quote = parsed.delivery_details?.rabbit_fare_usd;
    deliveryFee =
      typeof quote === "number" && quote >= 0 ? Math.round(quote * 100) / 100 : 0;
  }

  const order = await createOrder({
    tenant,
    items: parsed.items.map((it) => ({
      product_id: it.product_id,
      variant_id: it.variant_id ?? null,
      name: it.name,
      variant_name: it.variant_name ?? null,
      price_usd: it.price_usd,
      qty: it.qty,
      image: it.image ?? null,
    })),
    subtotalUsd: Math.round(subtotal * 100) / 100,
    deliveryFeeUsd: deliveryFee,
    customerName: parsed.customer_name,
    customerPhone: parsed.customer_phone,
    customerAddress: parsed.customer_address ?? null,
    customerNotes: parsed.customer_notes ?? null,
    paymentMethod: null,
    paymentReference: null,
    status: "pendiente",
    deliveryDetails: {
      ...parsed.delivery_details,
      delivery_method: parsed.delivery_method,
      quoted: true,
    },
    source: "storefront",
  });

  if (!order) {
    return NextResponse.json({ error: "No se pudo crear el pedido" }, { status: 500 });
  }

  const rates = await getRates();
  const rate = getRateForSource(rates, tenant.rate_source);

  return NextResponse.json(
    {
      ok: true,
      order_number: order.order_number,
      order_id: order.id,
      total_usd: order.total_usd,
      total_ved: order.total_ved,
      rate_value: rate,
    },
    { status: 201 },
  );
}
