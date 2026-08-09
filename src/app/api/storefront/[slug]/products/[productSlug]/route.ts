import { NextResponse } from "next/server";
import { getStorefrontProduct } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string; productSlug: string }> },
) {
  const { slug, productSlug } = await ctx.params;
  const data = await getStorefrontProduct(slug, productSlug);
  if (!data || !data.product) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json(data);
}
