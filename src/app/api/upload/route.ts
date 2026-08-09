import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantBySlug } from "@/lib/tenant";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "crypto";

// Public upload for customer payment proofs and storefront media.
// Files are stored under /<tenantId>/<purpose>/<uuid>.
const bodySchema = z.object({
  slug: z.string(),
  purpose: z.enum(["payment-proof", "product-image"]),
  filename: z.string().default("file"),
  data: z.string(), // base64 (raw, no prefix) or data URL
});

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: "Datos inválidos", details: (e as z.ZodError).issues },
      { status: 400 },
    );
  }

  const tenant = await getTenantBySlug(parsed.slug);
  if (!tenant || tenant.status !== "activa") {
    return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
  }

  let mime = "application/octet-stream";
  let base64 = parsed.data;
  const dataUrlMatch = parsed.data.match(/^data:([^;]+);base64,(.+)$/);
  if (dataUrlMatch) {
    mime = dataUrlMatch[1];
    base64 = dataUrlMatch[2];
  }

  const maxBytes = 5 * 1024 * 1024;
  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength === 0) {
    return NextResponse.json({ error: "Archivo vacío" }, { status: 400 });
  }
  if (buffer.byteLength > maxBytes) {
    return NextResponse.json({ error: "El archivo supera 5 MB" }, { status: 400 });
  }

  const ext = (mime.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "");
  const bucket = parsed.purpose === "payment-proof" ? "payment-proofs" : "product-images";
  const path = `${tenant.id}/${parsed.purpose}/${randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const { error } = await admin.storage.from(bucket).upload(path, buffer, {
    contentType: mime,
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: "No se pudo subir el archivo" }, { status: 500 });
  }

  const { data: urlData } = admin.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ ok: true, url: urlData.publicUrl });
}
