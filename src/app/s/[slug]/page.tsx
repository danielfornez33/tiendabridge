import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontData } from "@/lib/tenant";
import { StoreProductCard } from "@/components/storefront/product-card";
import { TemplateBanner } from "@/components/storefront/templates";
import type { TemplateId } from "@/components/storefront/templates";

export const dynamic = "force-dynamic";

export default async function StoreHome({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) notFound();

  const template = (data.tenant.template as TemplateId) ?? "minimal";
  const categories = data.categories as any[];
  const products = data.products as any[];
  const featured = products.filter((p: any) => p.is_featured);

  return (
    <div className="space-y-8">
      <TemplateBanner template={template} tenant={data.tenant} />

      {categories.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Categorías</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/s/${slug}/categoria/${c.slug}`}
                className="flex min-w-24 flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-3 text-center hover:border-teal-600"
              >
                {c.image_url ? (
                  <img src={c.image_url} alt={c.name} className="h-14 w-14 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-2xl">
                    📦
                  </div>
                )}
                <span className="text-xs font-medium text-slate-700">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-slate-900">Destacados</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((p: any) => (
              <StoreProductCard key={p.id} tenantSlug={slug} product={p} template={template} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">Catálogo</h2>
        {products.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center text-sm text-slate-500">
            Esta tienda está preparando su catálogo.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p: any) => (
              <StoreProductCard key={p.id} tenantSlug={slug} product={p} template={template} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
