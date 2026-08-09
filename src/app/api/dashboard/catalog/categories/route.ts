import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const categorySchema = z.object({
  name: z.string().min(2),
  parent_id: z.string().uuid().nullable().optional(),
  image_url: z.string().nullable().optional(),
  sort: z.number().default(0),
  is_active: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("categories")
    .select("*")
    .eq("tenant_id", auth.tenant_id)
    .order("sort", { ascending: true });
  if (error) return NextResponse.json({ error: "Error" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = categorySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("categories")
    .insert({
      tenant_id: auth.tenant_id,
      name: parsed.name,
      slug: slugify(parsed.name),
      parent_id: parsed.parent_id ?? null,
      image_url: parsed.image_url ?? null,
      sort: parsed.sort,
      is_active: parsed.is_active,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo crear la categoría" }, { status: 500 });
  return NextResponse.json({ ok: true, category: data }, { status: 201 });
}
