import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  category_id: z.string().uuid().nullable().optional(),
  description: z.string().nullable().optional(),
  base_price_usd: z.number().min(0).optional(),
  compare_at_price_usd: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).optional(),
  sku: z.string().nullable().optional(),
  images: z.array(z.string()).optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  upsell_product_id: z.string().uuid().nullable().optional(),
  cross_sell_product_id: z.string().uuid().nullable().optional(),
});

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("products")
    .select("*, categories(name)")
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(data);
}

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
  const update: Record<string, unknown> = { ...parsed };
  if (parsed.name) update.slug = slugify(parsed.name);

  const { data, error } = await admin
    .from("products")
    .update(update)
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  return NextResponse.json({ ok: true, product: data });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();
  await admin.from("product_variants").delete().eq("product_id", id).eq("tenant_id", auth.tenant_id);
  const { error } = await admin
    .from("products")
    .delete()
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id);

  if (error) return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
