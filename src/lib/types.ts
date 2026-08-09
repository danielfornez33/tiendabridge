export type TenantMode = "whatsapp" | "ecommerce";
export type RateSourceId = "bcv_usd" | "bcv_eur" | "binance_usdt";
export type OrderStatus =
  | "pendiente"
  | "por_verificar"
  | "pagado"
  | "despachado"
  | "cancelado";
export type DeliveryStatus =
  | "buscando"
  | "asignado"
  | "en_origen"
  | "en_camino"
  | "entregado"
  | "fallido";
export type PaymentType =
  | "pago_movil"
  | "transferencia"
  | "binance"
  | "zelle"
  | "paypal"
  | "zinli";

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_monthly_usd: number;
  features: Record<string, unknown>;
  is_active: boolean;
  sort: number;
  created_at: string;
}

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  plan_id: string | null;
  mode: TenantMode;
  template: string;
  rate_source: RateSourceId;
  whatsapp_number: string | null;
  logo_url: string | null;
  cover_color: string;
  currency_symbol: string;
  address: string | null;
  payment_instructions: string | null;
  rabbit_enabled: boolean;
  rabbit_api_key?: string | null;
  rabbit_credit_center: boolean;
  status: string;
  settings: Record<string, unknown>;
  created_at: string;
}

export interface PublicTenant {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  mode: TenantMode;
  template: string;
  rate_source: RateSourceId;
  whatsapp_number: string | null;
  logo_url: string | null;
  cover_color: string;
  currency_symbol: string;
  address: string | null;
  payment_instructions: string | null;
  rabbit_enabled: boolean;
  status?: string;
}

export interface Domain {
  id: string;
  tenant_id: string;
  domain: string;
  type: "subdomain" | "custom";
  is_primary: boolean;
  verified: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  tenant_id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  image_url: string | null;
  sort: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  tenant_id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  base_price_usd: number;
  compare_at_price_usd: number | null;
  stock: number;
  sku: string | null;
  images: string[];
  is_active: boolean;
  is_featured: boolean;
  upsell_product_id: string | null;
  cross_sell_product_id: string | null;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  tenant_id: string;
  product_id: string;
  name: string;
  attributes: Record<string, string>;
  price_usd: number;
  stock: number;
  sku: string | null;
  is_active: boolean;
}

export interface PaymentMethod {
  id: string;
  tenant_id: string;
  type: PaymentType;
  label: string;
  details: Record<string, string>;
  is_active: boolean;
  sort: number;
}

export interface Order {
  id: string;
  tenant_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  customer_notes: string | null;
  items: OrderItem[];
  subtotal_usd: number;
  delivery_fee_usd: number;
  total_usd: number;
  rate_value: number | null;
  rate_source: RateSourceId | null;
  total_ved: number | null;
  payment_method: PaymentType | null;
  payment_reference: string | null;
  payment_proof_url: string | null;
  status: OrderStatus;
  delivery_status: DeliveryStatus | null;
  delivery_details: Record<string, unknown>;
  rabbit_order_number: string | null;
  rabbit_order_id: string | null;
  tracking_url: string | null;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  product_id: string;
  variant_id?: string | null;
  name: string;
  variant_name?: string | null;
  price_usd: number;
  qty: number;
  image?: string | null;
}

export interface CartItem {
  product_id: string;
  variant_id?: string | null;
  slug: string;
  name: string;
  variant_name?: string | null;
  image?: string | null;
  price_usd: number;
  qty: number;
  stock: number;
}

export interface ExchangeRates {
  bcv_usd: number;
  bcv_eur: number;
  binance_usdt: number;
  updated_at: string;
}

export interface Profile {
  id: string;
  tenant_id: string | null;
  role: "super_admin" | "tenant_admin";
  full_name: string | null;
  email: string | null;
}
