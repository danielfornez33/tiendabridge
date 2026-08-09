import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefrontData } from "@/lib/tenant";
import { StoreLayoutClient } from "@/components/storefront/store-shell-client";
import { PwaRegister } from "@/components/storefront/pwa-register";
import type { TemplateId } from "@/components/storefront/templates";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) return { title: "Tienda no encontrada" };
  return {
    title: data.tenant.name,
    description: data.tenant.description ?? undefined,
  };
}

export default async function StoreLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: ReactNode;
}) {
  const { slug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) notFound();

  const template = (["minimal", "corporate", "deals", "appmobile", "catalog"].includes(
    data.tenant.template,
  )
    ? data.tenant.template
    : "minimal") as TemplateId;

  return (
    <>
      <PwaRegister />
      <StoreLayoutClient
        tenant={data.tenant as any}
        template={template}
        categories={data.categories}
      >
        {children}
      </StoreLayoutClient>
    </>
  );
}
