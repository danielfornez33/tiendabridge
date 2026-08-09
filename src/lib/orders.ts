import { randomDigits } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRates, getRateForSource, usdToVed } from "@/lib/rates";
import type { Order, OrderItem, Tenant } from "@/lib/types";

export function generateOrderNumber() {
  // e.g. TB-482917
  return `TB-${randomDigits(6)}`;
}

export function buildWhatsAppMessage(tenant: Tenant, items: OrderItem[], totalUsd: number, rate: number) {
  const lines = [
    `*Pedido - ${tenant.name}*`,
    "",
    ...items.map(
      (it) =>
        `- ${it.name}${it.variant_name ? ` (${it.variant_name})` : ""} x${it.qty} = USD ${it.price_usd.toFixed(2)}`,
    ),
    "",
    `*Total: USD ${totalUsd.toFixed(2)}*`,
    `*Total en Bs: ${(totalUsd * rate).toFixed(2)}*`,
  ];
  return lines.join("\n");
}

export async function createOrder(input: {
  tenant: Tenant;
  items: OrderItem[];
  subtotalUsd: number;
  deliveryFeeUsd: number;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  customerNotes?: string | null;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  status?: string;
  deliveryDetails?: Record<string, unknown>;
  source?: string;
}): Promise<Order | null> {
  const rates = await getRates();
  const rate = getRateForSource(rates, input.tenant.rate_source);
  const orderNumber = generateOrderNumber();

  const { data, error } = await createAdminClient()
    .from("orders")
    .insert({
      tenant_id: input.tenant.id,
      order_number: orderNumber,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      customer_address: input.customerAddress ?? null,
      customer_notes: input.customerNotes ?? null,
      items: input.items,
      subtotal_usd: input.subtotalUsd,
      delivery_fee_usd: input.deliveryFeeUsd,
      total_usd: input.subtotalUsd + input.deliveryFeeUsd,
      rate_value: rate,
      rate_source: input.tenant.rate_source,
      total_ved: usdToVed(input.subtotalUsd + input.deliveryFeeUsd, rate),
      payment_method: input.paymentMethod ?? null,
      payment_reference: input.paymentReference ?? null,
      status: input.status ?? "pendiente",
      delivery_details: input.deliveryDetails ?? {},
      source: input.source ?? "storefront",
    })
    .select("*")
    .single();
  if (error) return null;
  return data as Order;
}

export async function getOrderByNumber(tenantId: string, orderNumber: string): Promise<Order | null> {
  const { data } = await createAdminClient()
    .from("orders")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("order_number", orderNumber)
    .maybeSingle();
  return (data as Order | null) ?? null;
}
