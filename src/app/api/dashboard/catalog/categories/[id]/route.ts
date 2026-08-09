import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  parent_id: z.string().uuid().nullable().optional(),
  image_url: z.string().nullable().optional(),
  sort: z.number().optional(),
  is_active: z.boolean().optional(),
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
  const update: Record<string, unknown> = { ...parsed };
  if (parsed.name) update.slug = slugify(parsed.name);

  const { data, error } = await admin
    .from("categories")
    .update(update)
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  return NextResponse.json({ ok: true, category: data });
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
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("tenant_id", auth.tenant_id);

  if (error) return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
