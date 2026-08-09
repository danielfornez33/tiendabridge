import { NextResponse } from "next/server";
import { getPublicTenantBySlug } from "@/lib/tenant";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const tenant = await getPublicTenantBySlug(slug);
  if (!tenant || tenant.status !== "activa") {
    return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
    .select("id, type, label, details")
    .eq("tenant_id", tenant.id)
    .eq("is_active", true)
    .order("sort", { ascending: true });

  if (error) return NextResponse.json({ error: "Error" }, { status: 500 });
  return NextResponse.json(data ?? []);
}
