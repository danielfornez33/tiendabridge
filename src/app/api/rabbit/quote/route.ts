import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantBySlug } from "@/lib/tenant";
import { rabbitQuote } from "@/lib/rabbit";
import { planAllows } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  slug: z.string(),
  vehicle_type: z.enum(["bicycle", "motorcycle", "car", "van"]),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
});

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const tenant = await getTenantBySlug(parsed.slug);
  if (!tenant || tenant.status !== "activa") {
    return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
  }

  // Fetch plan features to gate the hidden Rabbit feature.
  let planFeatures = null;
  if (tenant.plan_id) {
    const { data } = await createAdminClient()
      .from("plans")
      .select("features")
      .eq("id", tenant.plan_id)
      .maybeSingle();
    planFeatures = (data?.features as Record<string, unknown> | null) ?? null;
  }

  if (!planAllows({ ...tenant, plan_features: planFeatures as any }, "rabbit_delivery")) {
    return NextResponse.json({ error: "Delivery no disponible" }, { status: 403 });
  }

  const quote = await rabbitQuote(tenant.id, parsed.vehicle_type, parsed.lat, parsed.lng);
  if (!quote) {
    return NextResponse.json({ error: "No se pudo cotizar el envío" }, { status: 502 });
  }

  return NextResponse.json(quote);
}
