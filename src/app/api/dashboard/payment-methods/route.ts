import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const methodSchema = z.object({
  type: z.enum(["pago_movil", "transferencia", "binance", "zelle", "paypal", "zinli"]),
  label: z.string().min(2),
  details: z.record(z.string(), z.string()).default({}),
  is_active: z.boolean().default(true),
  sort: z.number().default(0),
});

export async function GET() {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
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
    parsed = methodSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payment_methods")
    .insert({ tenant_id: auth.tenant_id, ...parsed })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Este método de pago ya existe" }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, method: data }, { status: 201 });
}
