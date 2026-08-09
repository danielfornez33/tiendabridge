import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { requireApiSuperAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import { ROOT_DOMAIN } from "@/lib/constants";

const createSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).max(40).regex(/^[a-z0-9-]+$/).optional(),
  email: z.string().email(),
  full_name: z.string().min(2).optional(),
  plan_id: z.string().uuid().optional().nullable(),
  mode: z.enum(["whatsapp", "ecommerce"]).default("whatsapp"),
  template: z.string().default("minimal"),
  whatsapp_number: z.string().optional().nullable(),
  password: z.string().min(8).optional(),
  create_subdomain: z.boolean().default(true),
});

export async function GET(req: Request) {
  const auth = await requireApiSuperAdmin();
  if (isErrorResponse(auth)) return auth;

  const url = new URL(req.url);
  const all = url.searchParams.get("all") === "1";
  const admin = createAdminClient();

  let query = admin.from("tenants").select("id, name, slug, status, created_at, plan_id");
  if (!all) query = query.order("created_at", { ascending: false }).limit(50);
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
  } catch (e) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const slug =
    parsed.slug ?? (slugify(parsed.name).slice(0, 40) || slugify(parsed.name));
  const password = parsed.password ?? randomBytes(9).toString("base64url");

  // Check slug availability
  const { data: existing } = await admin
    .from("tenants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "El slug ya está en uso" }, { status: 409 });
  }

  // Create auth user
  const { data: createdUser, error: userError } = await admin.auth.admin.createUser({
    email: parsed.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: parsed.full_name ?? parsed.name },
  });
  if (userError) {
    return NextResponse.json(
      { error: userError.message.includes("already") ? "El correo ya está registrado" : userError.message },
      { status: 400 },
    );
  }

  // Create tenant
  const { data: tenant, error: tenantError } = await admin
    .from("tenants")
    .insert({
      slug,
      name: parsed.name,
      plan_id: parsed.plan_id ?? null,
      mode: parsed.mode,
      template: parsed.template,
      whatsapp_number: parsed.whatsapp_number ?? null,
      status: "activa",
    })
    .select("*")
    .single();

  if (tenantError) {
    await admin.auth.admin.deleteUser(createdUser.user.id);
    return NextResponse.json({ error: "No se pudo crear la farmacia" }, { status: 500 });
  }

  // Create profile
  const { error: profileError } = await admin.from("profiles").insert({
    id: createdUser.user.id,
    tenant_id: tenant.id,
    role: "tenant_admin",
    full_name: parsed.full_name ?? parsed.name,
    email: parsed.email,
  });
  if (profileError) {
    return NextResponse.json({ error: "No se pudo asignar el perfil" }, { status: 500 });
  }

  // Create subdomain
  if (parsed.create_subdomain) {
    const root = ROOT_DOMAIN.split(":")[0];
    await admin.from("domains").insert({
      tenant_id: tenant.id,
      domain: `${slug}.${root}`,
      type: "subdomain",
      is_primary: true,
      verified: true,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      tenant,
      credentials: { email: parsed.email, password },
      subdomain: parsed.create_subdomain ? `${slug}.${ROOT_DOMAIN.split(":")[0]}` : null,
    },
    { status: 201 },
  );
}
