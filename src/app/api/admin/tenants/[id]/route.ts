import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiSuperAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  plan_id: z.string().uuid().nullable().optional(),
  status: z.enum(["activa", "suspendida"]).optional(),
  mode: z.enum(["whatsapp", "ecommerce"]).optional(),
  template: z.string().optional(),
  rate_source: z.enum(["bcv_usd", "bcv_eur", "binance_usdt"]).optional(),
  whatsapp_number: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  cover_color: z.string().optional(),
  description: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  rabbit_enabled: z.boolean().optional(),
  rabbit_api_key: z.string().nullable().optional(),
});

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();
  const { data, error } = await admin.from("tenants").select("*").eq("id", id).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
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
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  return NextResponse.json({ ok: true, tenant: data });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();

  const { data: profiles } = await admin
    .from("profiles")
    .select("id")
    .eq("tenant_id", id);

  const { error } = await admin.from("tenants").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });

  // Cleanup related auth users
  for (const p of profiles ?? []) {
    await admin.auth.admin.deleteUser(p.id);
  }
  return NextResponse.json({ ok: true });
}
