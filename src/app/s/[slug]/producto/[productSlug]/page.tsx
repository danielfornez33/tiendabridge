"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { ShoppingCart } from "lucide-react";
import { formatUSD } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useToast } from "@/components/toast";

interface Variant {
  id: string;
  name: string;
  price_usd: number;
  stock: number;
  is_active: boolean;
}

interface ProductData {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  base_price_usd: number;
  compare_at_price_usd?: number | null;
  stock: number;
  images: string[];
  is_featured?: boolean;
  upsell_product_id?: string | null;
  cross_sell_product_id?: string | null;
  categories?: { name: string } | null;
  product_variants?: Variant[];
}

export default function ProductoDetallePage() {
  const params = useParams();
  const { toast } = useToast();
  const slug = params.slug as string;
  const productSlug = params.productSlug as string;

  const [data, setData] = useState<{ tenant: any; product: ProductData } | null>(null);
  const [variantId, setVariantId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  const add = useCart((s) => s.add);

  useEffect(() => {
    fetch(`/api/storefront/${slug}/products/${productSlug}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        const active = (d?.product?.product_variants ?? []).find((v: Variant) => v.is_active);
        if (active) setVariantId(active.id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug, productSlug]);

  const product = data?.product;
  const tenant = data?.tenant;

  const selectedVariant = useMemo(
    () => product?.product_variants?.find((v) => v.id === variantId),
    [product, variantId],
  );

  if (loading) return <p className="py-20 text-center text-sm text-slate-500">Cargando…</p>;
  if (!product || !tenant) return <p className="py-20 text-center text-sm text-slate-500">Producto no encontrado</p>;

  const price = selectedVariant?.price_usd ?? product.base_price_usd;
  const stock = selectedVariant?.stock ?? product.stock;
  const out = stock <= 0;
  const discounted = product.compare_at_price_usd && product.compare_at_price_usd > price;

  const addToCart = () => {
    if (out) return;
    add({
      product_id: product.id,
      variant_id: selectedVariant?.id ?? undefined,
      slug: product.slug,
      name: product.name,
      variant_name: selectedVariant?.name,
      image: product.images?.[0] ?? null,
      price_usd: price,
      qty,
      stock,
    });
    toast("Agregado al carrito");
  };

  const whatsapp = tenant.whatsapp_number ? `https://wa.me/${tenant.whatsapp_number.replace(/\D/g, "")}` : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/s/${slug}`} className="text-sm text-slate-500 hover:text-slate-900">
        ← Volver a la tienda
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="overflow-hidden rounded-xl bg-slate-50">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.name} className="aspect-square w-full object-cover" />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center text-8xl">💊</div>
          )}
        </div>

        <div className="space-y-4">
          {product.categories?.name && (
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {product.categories.name}
            </p>
          )}
          <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>

          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold text-slate-900">{formatUSD(price)}</p>
            {discounted && (
              <p className="text-lg text-slate-400 line-through">{formatUSD(product.compare_at_price_usd!)}</p>
            )}
          </div>

          {product.product_variants?.some((v) => v.is_active) && (
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">Presentación</p>
              <div className="flex flex-wrap gap-2">
                {product.product_variants
                  .filter((v) => v.is_active)
                  .map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setVariantId(v.id)}
                      className={
                        variantId === v.id
                          ? "rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
                          : "rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                      }
                    >
                      {v.name} · {formatUSD(v.price_usd)}
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <p className="text-sm font-medium text-slate-700">Cantidad</p>
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-50"
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-medium">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(stock, q + 1))}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-50"
              >
                +
              </button>
            </div>
          </div>

          <button
            onClick={addToCart}
            disabled={out}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <ShoppingCart className="h-4 w-4" />
            {out ? "Agotado" : "Agregar al carrito"}
          </button>

          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Consultar por WhatsApp
            </a>
          )}

          {product.description && (
            <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
