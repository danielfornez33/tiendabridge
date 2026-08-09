-- 00001_helpers.sql
-- Enums and security helper functions.
-- gen_random_uuid() is core since PostgreSQL 13 (Supabase uses PG15+).

-- ---------- Enums ----------
create type public.tenant_mode as enum ('whatsapp', 'ecommerce');
create type public.rate_source as enum ('bcv_usd', 'bcv_eur', 'binance_usdt');
create type public.order_status as enum ('pendiente', 'por_verificar', 'pagado', 'despachado', 'cancelado');
create type public.delivery_status as enum ('buscando', 'asignado', 'en_origen', 'en_camino', 'entregado', 'fallido');
create type public.payment_type as enum ('pago_movil', 'transferencia', 'binance', 'zelle', 'paypal', 'zinli');
create type public.subscription_status as enum ('activa', 'cancelada', 'vencida', 'prueba');

-- Note: the security helper functions (current_tenant_id, is_super_admin,
-- get_public_tenant) are defined in 00002_core.sql, after their referenced
-- tables exist.
