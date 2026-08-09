import { notFound } from "next/navigation";
import { getStorefrontData } from "@/lib/tenant";
import { StoreProductCard } from "@/components/storefront/product-card";
import type { TemplateId } from "@/components/storefront/templates";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string; categorySlug: string }>;
}) {
  const { slug, categorySlug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) notFound();

  const template = (data.tenant.template as TemplateId) ?? "minimal";
  const category = (data.categories as any[]).find((c) => c.slug === categorySlug);
  if (!category) notFound();

  const products = (data.products as any[]).filter((p) => p.category_id === category.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{category.name}</h1>
        <p className="mt-1 text-sm text-slate-500">{products.length} productos</p>
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center text-sm text-slate-500">
          Sin productos en esta categoría.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p: any) => (
            <StoreProductCard key={p.id} tenantSlug={slug} product={p} template={template} />
          ))}
        </div>
      )}
    </div>
  );
}
