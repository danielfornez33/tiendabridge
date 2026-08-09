import { NextResponse } from "next/server";
import { getPublicTenantBySlug } from "@/lib/tenant";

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
  return NextResponse.json(tenant);
}
