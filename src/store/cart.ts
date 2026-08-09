"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/lib/types";

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (productId: string, variantId?: string | null) => void;
  setQty: (productId: string, qty: number, variantId?: string | null) => void;
  clear: () => void;
  count: () => number;
  subtotalUsd: () => number;
}

const key = (productId: string, variantId?: string | null) =>
  variantId ? `${productId}:${variantId}` : productId;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      add: (item) =>
        set((state) => {
          const k = key(item.product_id, item.variant_id);
          const existing = state.items.find(
            (i) => key(i.product_id, i.variant_id) === k,
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                key(i.product_id, i.variant_id) === k
                  ? { ...i, qty: Math.min(i.qty + item.qty, i.stock || i.qty + item.qty) }
                  : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),

  remove: (productId: string, variantId?: string | null) =>
    set((state) => ({
      items: state.items.filter((i) => key(i.product_id, i.variant_id) !== key(productId, variantId)),
    })),

  setQty: (productId, qty, variantId) =>
    set((state) => ({
      items: state.items.map((i) =>
        key(i.product_id, i.variant_id) === key(productId, variantId)
          ? { ...i, qty: Math.max(0, Math.min(qty, i.stock)) }
          : i,
      ),
    })),

      clear: () => set({ items: [] }),

      count: () => get().items.reduce((acc, i) => acc + i.qty, 0),

      subtotalUsd: () =>
        Math.round(get().items.reduce((acc, i) => acc + i.price_usd * i.qty, 0) * 100) / 100,
    }),
    { name: "tb-cart" },
  ),
);
