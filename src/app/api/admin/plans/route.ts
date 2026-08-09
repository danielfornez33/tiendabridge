import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiSuperAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const createSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional().nullable(),
  price_monthly_usd: z.number().min(0).default(0),
  features: z.record(z.string(), z.any()).default({}),
  sort: z.number().default(0),
});

export async function GET(req: Request) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const url = new URL(req.url);
  const includeInactive = url.searchParams.get("include_inactive") === "true";
  const admin = createAdminClient();
  let query = admin.from("plans").select("*").order("sort", { ascending: true });
  if (!includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Error" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: Request) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = createSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("plans")
    .insert(parsed)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo crear el plan" }, { status: 500 });
  return NextResponse.json({ ok: true, plan: data }, { status: 201 });
}
