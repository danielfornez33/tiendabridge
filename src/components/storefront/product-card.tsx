"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { cn, formatUSD } from "@/lib/utils";
import { useCart } from "@/store/cart";
import type { TemplateId } from "@/components/storefront/templates";
import { TEMPLATE_STYLES } from "@/components/storefront/templates";

export function StoreProductCard({
  tenantSlug,
  product,
  template,
}: {
  tenantSlug: string;
  product: {
    id: string;
    name: string;
    slug: string;
    base_price_usd: number;
    compare_at_price_usd?: number | null;
    images: string[];
    is_featured?: boolean;
    stock?: number;
  };
  template: TemplateId;
}) {
  const add = useCart((s) => s.add);
  const t = TEMPLATE_STYLES[template];
  const discounted =
    product.compare_at_price_usd && product.compare_at_price_usd > product.base_price_usd;
  const out = (product.stock ?? 0) <= 0;

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (out) return;
    add({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images?.[0] ?? null,
      price_usd: product.base_price_usd,
      qty: 1,
      stock: product.stock ?? 0,
    });
  };

  return (
    <Link
      href={`/s/${tenantSlug}/producto/${product.slug}`}
      className={cn("group flex flex-col overflow-hidden transition-shadow hover:shadow-md", t.card)}
    >
      <div className="relative aspect-square overflow-hidden bg-slate-50">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl">💊</div>
        )}
        {discounted && (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            -{Math.round((1 - product.base_price_usd / product.compare_at_price_usd!) * 100)}%
          </span>
        )}
        {out && (
          <span className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-sm font-semibold text-white">
            Agotado
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="line-clamp-2 text-sm font-medium text-slate-800">{product.name}</p>
        <div className="mt-auto pt-2">
          <p className="text-base font-bold text-slate-900">{formatUSD(product.base_price_usd)}</p>
          {discounted && (
            <p className="text-xs text-slate-400 line-through">
              {formatUSD(product.compare_at_price_usd!)}
            </p>
          )}
          <button
            onClick={quickAdd}
            disabled={out}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2 py-1.5 text-xs font-medium text-white disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Agregar
          </button>
        </div>
      </div>
    </Link>
  );
}
