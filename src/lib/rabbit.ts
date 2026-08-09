import { createAdminClient } from "@/lib/supabase/admin";
import { randomBytes, createHmac, timingSafeEqual } from "crypto";

// Rabbit Delivery — server-only integration client. Never exposed to the
// browser. API key lives in the tenants table (service-role only).

const BASE = process.env.RABBIT_API_BASE || "https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api";

export interface RabbitQuote {
  distance_km: number;
  calculated_fare: number;
  vehicle_type: string;
  currency: string;
}

export interface RabbitCreateOrderResponse {
  success: boolean;
  order_id?: string;
  order_number?: string;
  calculated_fare?: number;
  distance_km?: number;
  status?: string;
  tracking_url?: string;
  idempotent_replay?: boolean;
}

async function request(
  apiKey: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${BASE}${path}`, {
    method: init.method || "GET",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

async function getTenantKey(tenantId: string): Promise<string | null> {
  const { data } = await createAdminClient()
    .from("tenants")
    .select("rabbit_api_key")
    .eq("id", tenantId)
    .maybeSingle();
  return (data?.rabbit_api_key as string | null) ?? null;
}

function buildExternalId(tenantSlug: string, orderNumber: string) {
  return `TB-${tenantSlug}-${orderNumber}`;
}

export async function rabbitQuote(
  tenantId: string,
  vehicleType: string,
  lat?: number | null,
  lng?: number | null,
): Promise<RabbitQuote | null> {
  const apiKey = await getTenantKey(tenantId);
  if (!apiKey) return null;

  const params = new URLSearchParams({ vehicle_type: vehicleType });
  if (lat != null && lng != null) {
    params.set("delivery_lat", String(lat));
    params.set("delivery_lng", String(lng));
  }
  const { ok, data } = await request(apiKey, `/v1/quote?${params.toString()}`);
  if (!ok) return null;
  return data as RabbitQuote;
}

export async function rabbitCreateOrder(input: {
  tenantId: string;
  tenantSlug: string;
  orderNumber: string;
  delivery_address: string;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
  recipient_name: string;
  recipient_phone: string;
  delivery_instructions?: string | null;
  vehicle_type: string;
  payment_method: "credit_center" | "cash";
}): Promise<RabbitCreateOrderResponse | null> {
  const apiKey = await getTenantKey(input.tenantId);
  if (!apiKey) return null;

  const { ok, data } = await request(apiKey, "/v1/orders", {
    method: "POST",
    body: {
      delivery_address: input.delivery_address,
      delivery_lat: input.delivery_lat ?? undefined,
      delivery_lng: input.delivery_lng ?? undefined,
      recipient_name: input.recipient_name,
      recipient_phone: input.recipient_phone,
      delivery_instructions: input.delivery_instructions ?? undefined,
      vehicle_type: input.vehicle_type,
      payment_method: input.payment_method,
      external_id: buildExternalId(input.tenantSlug, input.orderNumber),
      external_source: "tiendabridge",
    },
  });
  if (!ok) return null;
  return data as RabbitCreateOrderResponse;
}

export async function rabbitOrderStatus(
  tenantId: string,
  rabbitOrderNumber: string,
): Promise<any | null> {
  const apiKey = await getTenantKey(tenantId);
  if (!apiKey) return null;
  const { ok, data } = await request(apiKey, `/v1/orders/${rabbitOrderNumber}`);
  if (!ok) return null;
  return data;
}

export async function rabbitCancelOrder(
  tenantId: string,
  rabbitOrderNumber: string,
): Promise<boolean> {
  const apiKey = await getTenantKey(tenantId);
  if (!apiKey) return false;
  const { ok } = await request(apiKey, `/v1/orders/${rabbitOrderNumber}/cancel`, {
    method: "POST",
  });
  return ok;
}

export async function rabbitRegisterWebhook(input: {
  tenantId: string;
  url: string;
  secret: string;
}): Promise<boolean> {
  const apiKey = await getTenantKey(input.tenantId);
  if (!apiKey) return false;
  const { ok } = await request(apiKey, "/v1/webhooks", {
    method: "POST",
    body: {
      url: input.url,
      events: [
        "order.accepted",
        "order.pickup",
        "order.in_transit",
        "order.delivered",
        "order.cancelled",
        "order.created",
      ],
      secret: input.secret,
      source: "tiendabridge",
    },
  });
  return ok;
}

// Verifies the X-Rabbit-Signature HMAC header against the raw body.
export function verifyRabbitSignature(
  rawBody: Buffer | string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function generateRabbitSecret() {
  return randomBytes(32).toString("hex");
}

// Rabbit API statuses -> our delivery_status enum
export function rabbitStatusToDelivery(status: string): string | null {
  switch (status) {
    case "pending_payment":
    case "pending":
      return "buscando";
    case "accepted":
      return "asignado";
    case "pickup":
      return "en_origen";
    case "in_transit":
      return "en_camino";
    case "delivered":
      return "entregado";
    case "cancelled":
    case "failed":
      return "fallido";
    default:
      return null;
  }
}
