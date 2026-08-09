export const ROOT_DOMAIN =
  process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";

export const STORE_TEMPLATES = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Limpia, blanca y centrada en el producto.",
  },
  {
    id: "corporate",
    name: "Corporativa",
    description: "Cabecera sólida y cuadrícula densa tipo farmacia profesional.",
  },
  {
    id: "deals",
    name: "Ofertas",
    description: "Banners, badges y precios destacados.",
  },
  {
    id: "appmobile",
    name: "App Móvil",
    description: "Navegación inferior estilo app nativa.",
  },
  {
    id: "catalog",
    name: "Catálogo",
    description: "Formato revista con imágenes grandes.",
  },
] as const;

export type TemplateId = (typeof STORE_TEMPLATES)[number]["id"];

export const RATE_SOURCES = [
  { id: "bcv_usd", label: "BCV Dólar (USD)" },
  { id: "bcv_eur", label: "BCV Euro (EUR)" },
  { id: "binance_usdt", label: "Binance USDT" },
] as const;

export type RateSourceId = (typeof RATE_SOURCES)[number]["id"];

export const ORDER_STATUSES = [
  { id: "pendiente", label: "Pendiente", color: "bg-amber-100 text-amber-800" },
  { id: "por_verificar", label: "Por Verificar", color: "bg-blue-100 text-blue-800" },
  { id: "pagado", label: "Pagado", color: "bg-emerald-100 text-emerald-800" },
  { id: "despachado", label: "Despachado", color: "bg-indigo-100 text-indigo-800" },
  { id: "cancelado", label: "Cancelado", color: "bg-red-100 text-red-800" },
] as const;

export const DELIVERY_STATUSES = [
  { id: "buscando", label: "Buscando conductor", color: "bg-slate-100 text-slate-700" },
  { id: "asignado", label: "Conductor asignado", color: "bg-amber-100 text-amber-800" },
  { id: "en_origen", label: "Conductor en el origen", color: "bg-orange-100 text-orange-800" },
  { id: "en_camino", label: "En camino", color: "bg-sky-100 text-sky-800" },
  { id: "entregado", label: "Entregado", color: "bg-emerald-100 text-emerald-800" },
  { id: "fallido", label: "Entrega fallida", color: "bg-red-100 text-red-800" },
] as const;

export const PAYMENT_TYPES = [
  { id: "pago_movil", label: "Pago Móvil", fields: ["banco", "telefono", "cedula"] },
  { id: "transferencia", label: "Transferencia Nacional", fields: ["banco", "cuenta", "titular"] },
  { id: "binance", label: "Binance", fields: ["email", "usuario"] },
  { id: "zelle", label: "Zelle", fields: ["email", "titular"] },
  { id: "paypal", label: "PayPal", fields: ["email", "titular"] },
  { id: "zinli", label: "Zinli", fields: ["telefono", "cedula"] },
] as const;

export const RABBIT_VEHICLES = [
  { id: "bicycle", label: "Bicicleta" },
  { id: "motorcycle", label: "Moto" },
  { id: "car", label: "Automóvil" },
  { id: "van", label: "Camioneta" },
] as const;
