import type { Tenant } from "@/lib/types";

export interface PlanFeatures {
  max_products: number;
  max_categories: number;
  templates: string[];
  ecommerce_mode: boolean;
  custom_domain: boolean;
  rabbit_delivery: boolean;
  variants: boolean;
  upsells: boolean;
}

export const DEFAULT_FEATURES: PlanFeatures = {
  max_products: 50,
  max_categories: 20,
  templates: ["minimal"],
  ecommerce_mode: false,
  custom_domain: false,
  rabbit_delivery: false,
  variants: false,
  upsells: false,
};

export function getPlanFeatures(
  tenant: Pick<Tenant, "plan_id"> & { plan_features?: PlanFeatures | null },
  features?: PlanFeatures | null,
): PlanFeatures {
  const merged = { ...DEFAULT_FEATURES, ...(features ?? tenant.plan_features ?? {}) };
  return merged;
}

export function canUseTemplate(plan: PlanFeatures | null, template: string): boolean {
  if (!plan) return template === "minimal";
  return plan.templates.includes(template);
}

export function planAllows(tenant: Tenant & { plan_features?: PlanFeatures | null }, feature: keyof PlanFeatures): boolean {
  const p = getPlanFeatures(tenant);
  const allowed = p[feature];
  // rabbit_delivery also requires the tenant flag to be enabled
  if (feature === "rabbit_delivery") return !!allowed && !!tenant.rabbit_enabled;
  return !!allowed;
}
