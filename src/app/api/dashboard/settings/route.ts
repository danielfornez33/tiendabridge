import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
  mode: z.enum(["whatsapp", "ecommerce"]).optional(),
  template: z.string().optional(),
  rate_source: z.enum(["bcv_usd", "bcv_eur", "binance_usdt"]).optional(),
  whatsapp_number: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  cover_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  currency_symbol: z.string().optional(),
  address: z.string().nullable().optional(),
  payment_instructions: z.string().nullable().optional(),
});

export async function GET() {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("tenants")
    .select("*, plans(id, name, price_monthly_usd, features)")
    .eq("id", auth.tenant_id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = updateSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("tenants")
    .update(parsed)
    .eq("id", auth.tenant_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  return NextResponse.json({ ok: true, tenant: data });
}
