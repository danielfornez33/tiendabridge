"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Trash2 } from "lucide-react";
import { formatUSD } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { cn } from "@/lib/utils";

export default function CarritoPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { items, setQty, remove, subtotalUsd } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Tu carrito está vacío</h1>
        <p className="mt-1 text-sm text-slate-500">Agrega productos para comenzar tu pedido.</p>
        <Link
          href={`/s/${slug}`}
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Tu carrito</h1>
      <ul className="space-y-3">
        {items.map((it) => (
          <li
            key={`${it.product_id}:${it.variant_id ?? ""}`}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            {it.image ? (
              <img src={it.image} alt={it.name} className="h-16 w-16 rounded-lg object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-2xl">💊</div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-800">{it.name}</p>
              {it.variant_name && <p className="text-xs text-slate-500">{it.variant_name}</p>}
              <p className="text-sm font-semibold text-slate-900">{formatUSD(it.price_usd)}</p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                onClick={() => setQty(it.product_id, it.qty - 1, it.variant_id)}
                className="px-2 py-1 text-slate-600 hover:bg-slate-50"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-medium">{it.qty}</span>
              <button
                onClick={() => setQty(it.product_id, it.qty + 1, it.variant_id)}
                className="px-2 py-1 text-slate-600 hover:bg-slate-50"
              >
                +
              </button>
            </div>
            <span className="w-16 text-right font-semibold text-slate-900">
              {formatUSD(it.price_usd * it.qty)}
            </span>
            <button
              onClick={() => remove(it.product_id, it.variant_id)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <div className={cn("mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4")}>
        <p className="font-semibold text-slate-700">Subtotal</p>
        <p className="text-xl font-bold text-slate-900">{formatUSD(subtotalUsd())}</p>
      </div>

      <Link
        href={`/s/${slug}/checkout`}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Continuar con el pedido
      </Link>
    </div>
  );
}
