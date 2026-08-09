import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const updateSchema = z.object({
  label: z.string().min(2).optional(),
  details: z.record(z.string(), z.string()).optional(),
  is_active: z.boolean().optional(),
  sort: z.number().optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiTenantAdmin();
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
    .from("payment_methods")
    .update(parsed)
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  return NextResponse.json({ ok: true, method: data });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();
  const { error } = await admin
    .from("payment_methods")
    .delete()
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id);

  if (error) return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
