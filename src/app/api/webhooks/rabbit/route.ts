import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyRabbitSignature, rabbitStatusToDelivery } from "@/lib/rabbit";

// Rabbit Delivery webhook receiver.
// Verifies the X-Rabbit-Signature HMAC per tenant secret, then syncs the
// delivery status onto the matching order. Idempotent (dedupes by status).

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = Buffer.from(await req.arrayBuffer());
  const signature = req.headers.get("X-Rabbit-Signature");

  let event: any = null;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return new Response("invalid body", { status: 400 });
  }

  const orderId = event?.order_id || event?.order_number || event?.data?.order_id;
  const eventStatus = event?.status || event?.event?.split(".")[1] || null;

  if (!orderId) {
    return new Response("no order", { status: 400 });
  }

  const admin = createAdminClient();

  // Find the order + its tenant secret.
  let orderQuery;
  if (typeof orderId === "string" && orderId.startsWith("ORD-")) {
    orderQuery = admin
      .from("orders")
      .select("id, tenant_id, rabbit_order_number, delivery_status, status, rabbit_order_id")
      .eq("rabbit_order_number", orderId);
  } else {
    orderQuery = admin
      .from("orders")
      .select("id, tenant_id, rabbit_order_number, delivery_status, status, rabbit_order_id")
      .eq("rabbit_order_id", orderId);
  }

  const { data: orders, error } = await orderQuery.limit(1);
  if (error || !orders || orders.length === 0) {
    return new Response("order not found", { status: 404 });
  }

  const order = orders[0];

  const { data: tenant } = await admin
    .from("tenants")
    .select("rabbit_webhook_secret, rabbit_api_key")
    .eq("id", order.tenant_id)
    .maybeSingle();

  const secret = tenant?.rabbit_webhook_secret || tenant?.rabbit_api_key;
  if (!secret || !verifyRabbitSignature(raw, signature, secret)) {
    return new Response("invalid signature", { status: 401 });
  }

  const deliveryStatus = rabbitStatusToDelivery(eventStatus || "");
  const driverName = event?.driver_name ?? null;
  const driverPhone = event?.driver_phone ?? null;
  const trackingUrl =
    event?.tracking_url ??
    (order.rabbit_order_id
      ? `https://app.rabbitdelivery.app/track/${order.rabbit_order_id}`
      : null);

  // Only write if something changed (idempotency).
  if (deliveryStatus && deliveryStatus !== order.delivery_status) {
    await admin
      .from("orders")
      .update({
        delivery_status: deliveryStatus,
        delivery_details: {
          driver_name: driverName,
          driver_phone: driverPhone,
          last_event: event?.event ?? null,
          updated_at: new Date().toISOString(),
        },
        tracking_url: trackingUrl,
        // "entregado" also marks the order dispatched/completed at order level.
        ...(deliveryStatus === "entregado" && order.status !== "despachado"
          ? { status: "despachado" }
          : {}),
      })
      .eq("id", order.id);
  }

  return new Response("ok", { status: 200 });
}
