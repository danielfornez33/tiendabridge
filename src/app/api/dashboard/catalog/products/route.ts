import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const productSchema = z.object({
  name: z.string().min(2),
  category_id: z.string().uuid().nullable().optional(),
  description: z.string().nullable().optional(),
  base_price_usd: z.number().min(0),
  compare_at_price_usd: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).default(0),
  sku: z.string().nullable().optional(),
  images: z.array(z.string()).default([]),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  upsell_product_id: z.string().uuid().nullable().optional(),
  cross_sell_product_id: z.string().uuid().nullable().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        name: z.string().min(1),
        attributes: z.record(z.string(), z.any()).default({}),
        price_usd: z.number().min(0),
        stock: z.number().int().min(0).default(0),
        sku: z.string().nullable().optional(),
        is_active: z.boolean().default(true),
      }),
    )
    .optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = productSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const slug = slugify(parsed.name);

  const { data: product, error } = await admin
    .from("products")
    .insert({
      tenant_id: auth.tenant_id,
      name: parsed.name,
      slug,
      category_id: parsed.category_id ?? null,
      description: parsed.description ?? null,
      base_price_usd: parsed.base_price_usd,
      compare_at_price_usd: parsed.compare_at_price_usd ?? null,
      stock: parsed.stock,
      sku: parsed.sku ?? null,
      images: parsed.images,
      is_active: parsed.is_active,
      is_featured: parsed.is_featured,
      upsell_product_id: parsed.upsell_product_id ?? null,
      cross_sell_product_id: parsed.cross_sell_product_id ?? null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo crear el producto" }, { status: 500 });

  if (parsed.variants?.length) {
    await admin.from("product_variants").insert(
      parsed.variants.map((v) => ({
        tenant_id: auth.tenant_id,
        product_id: product.id,
        name: v.name,
        attributes: v.attributes,
        price_usd: v.price_usd,
        stock: v.stock,
        sku: v.sku ?? null,
        is_active: v.is_active,
      })),
    );
  }

  return NextResponse.json({ ok: true, product }, { status: 201 });
}
