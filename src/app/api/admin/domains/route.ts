import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiSuperAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const domainSchema = z.object({
  tenant_id: z.string().uuid(),
  domain: z.string().min(3).max(255),
  type: z.enum(["custom", "subdomain"]).default("custom"),
  is_primary: z.boolean().default(false),
});

export async function GET() {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("domains")
    .select("*, tenants(id, name, slug)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Error" }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(req: Request) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = domainSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("domains")
    .select("id")
    .eq("domain", parsed.domain)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "Ese dominio ya está registrado" }, { status: 409 });
  }

  const { data: tenant } = await admin
    .from("tenants")
    .select("id, slug")
    .eq("id", parsed.tenant_id)
    .maybeSingle();
  if (!tenant) {
    return NextResponse.json({ error: "Farmacia no encontrada" }, { status: 404 });
  }

  const isSubdomain = parsed.type === "subdomain" || parsed.domain.startsWith("localhost");
  const { data, error } = await admin.from("domains").insert({
    tenant_id: parsed.tenant_id,
    domain: parsed.domain,
    type: parsed.type,
    is_primary: parsed.is_primary,
    verified: isSubdomain,
  }).select("*").single();

  if (error) {
    return NextResponse.json({ error: "No se pudo registrar el dominio" }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
