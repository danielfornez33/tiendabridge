import { NextResponse } from "next/server";
import { requireApiSuperAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const admin = createAdminClient();

  const patch: Record<string, unknown> = {};
  if (typeof body.verified === "boolean") patch.verified = body.verified;
  if (typeof body.is_primary === "boolean") patch.is_primary = body.is_primary;

  const { data, error } = await admin
    .from("domains")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    return NextResponse.json({ error: "No se pudo actualizar" }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const { id } = await ctx.params;
  const admin = createAdminClient();
  const { error } = await admin.from("domains").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
