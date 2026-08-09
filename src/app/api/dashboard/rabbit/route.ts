import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateRabbitSecret, rabbitRegisterWebhook } from "@/lib/rabbit";
import { ROOT_DOMAIN } from "@/lib/constants";

const updateSchema = z.object({
  rabbit_api_key: z.string().min(10).optional(),
  rabbit_credit_center: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("tenants")
    .select("id, rabbit_enabled, rabbit_credit_center, rabbit_api_key")
    .eq("id", auth.tenant_id)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = updateSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();

  const update: Record<string, unknown> = { ...parsed };
  if (parsed.rabbit_api_key) {
    // (Re)generate webhook secret and register with Rabbit.
    const secret = generateRabbitSecret();
    const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL || `http://${ROOT_DOMAIN}`}${process.env.RABBIT_WEBHOOK_PATH || "/api/webhooks/rabbit"}`;
    const registered = await rabbitRegisterWebhook({
      tenantId: auth.tenant_id!,
      url: webhookUrl,
      secret,
    });
    if (registered) update.rabbit_webhook_secret = secret;
    update.rabbit_enabled = true;
  }

  const { data, error } = await admin
    .from("tenants")
    .update(update)
    .eq("id", auth.tenant_id!)
    .select("id, rabbit_enabled, rabbit_credit_center")
    .single();

  if (error) return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  return NextResponse.json({ ok: true, tenant: data });
}
