import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import { requireApiTenantAdmin, isErrorResponse } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  purpose: z.enum(["product-image", "logo"]),
  data: z.string(),
});

export async function POST(req: Request) {
  const auth = await requireApiTenantAdmin();
  if (isErrorResponse(auth)) return auth;

  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  let mime = "application/octet-stream";
  let base64 = parsed.data;
  const m = parsed.data.match(/^data:([^;]+);base64,(.+)$/);
  if (m) {
    mime = m[1];
    base64 = m[2];
  }

  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength === 0) return NextResponse.json({ error: "Archivo vacío" }, { status: 400 });
  if (buffer.byteLength > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "El archivo supera 5 MB" }, { status: 400 });
  }

  const ext = (mime.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "");
  const bucket = parsed.purpose === "logo" ? "logos" : "product-images";
  const path = `${auth.tenant_id}/${parsed.purpose}/${randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const { error } = await admin.storage.from(bucket).upload(path, buffer, { contentType: mime });
  if (error) return NextResponse.json({ error: "No se pudo subir" }, { status: 500 });

  const { data: urlData } = admin.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ ok: true, url: urlData.publicUrl });
}
