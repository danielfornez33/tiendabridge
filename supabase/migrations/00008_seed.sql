-- 00008_seed.sql
-- Default plans, demo tenant and demo catalog.

-- ---------- Plans ----------
insert into public.plans (name, slug, description, price_monthly_usd, sort, features) values
  (
    'Básico',
    'basico',
    'Ideal para arrancar con Modo WhatsApp.',
    9.99,
    1,
    '{"max_products": 100, "max_categories": 30, "templates": ["minimal"], "ecommerce_mode": false, "custom_domain": false, "rabbit_delivery": false, "variants": false, "upsells": false}'
  ),
  (
    'Pro',
    'pro',
    'Full e-commerce y más plantillas.',
    29.99,
    2,
    '{"max_products": 1000, "max_categories": 100, "templates": ["minimal", "corporate", "deals"], "ecommerce_mode": true, "custom_domain": false, "rabbit_delivery": false, "variants": true, "upsells": true}'
  ),
  (
    'Premium',
    'premium',
    'Todo incluido: dominio propio, 5 plantillas y delivery con Rabbit.',
    79.99,
    3,
    '{"max_products": 999999, "max_categories": 999, "templates": ["minimal", "corporate", "deals", "appmobile", "catalog"], "ecommerce_mode": true, "custom_domain": true, "rabbit_delivery": true, "variants": true, "upsells": true}'
  )
on conflict (slug) do nothing;

-- ---------- Demo tenant ----------
insert into public.tenants (
  slug, name, description, plan_id, mode, template, rate_source,
  whatsapp_number, cover_color, address, payment_instructions, rabbit_enabled
) values (
  'farmacia-demo',
  'Farmacia Demo',
  'Farmacia de demostración TiendaBridge.',
  (select id from public.plans where slug = 'premium'),
  'ecommerce',
  'minimal',
  'bcv_usd',
  '584121234567',
  '#0f766e',
  'Av. Principal, Caracas',
  'Luego de realizar el pago, envía tu comprobante por el formulario del pedido.',
  false
) on conflict (slug) do nothing;

-- ---------- Demo categories ----------
insert into public.categories (tenant_id, name, slug, sort)
select t.id, c.name, c.slug, c.sort
from public.tenants t
cross join (values
  ('Medicamentos', 'medicamentos', 1),
  ('Cuidado Personal', 'cuidado-personal', 2),
  ('Vitaminas y Suplementos', 'vitaminas-y-suplementos', 3),
  ('Bebé y Mamá', 'bebe-y-mama', 4)
) as c(name, slug, sort)
where t.slug = 'farmacia-demo'
on conflict (tenant_id, slug) do nothing;

-- ---------- Demo products ----------
insert into public.products (
  tenant_id, category_id, name, slug, description, base_price_usd,
  compare_at_price_usd, stock, sku, images, is_active, is_featured
)
select
  t.id,
  c.id,
  p.name, p.slug, p.description, p.base_price_usd,
  p.compare_at_price_usd, p.stock, p.sku,
  jsonb_build_array('https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800'),
  true, p.is_featured
from public.tenants t
join public.categories c on c.tenant_id = t.id
cross join (values
  ('Paracetamol 500mg x20', 'paracetamol-500mg', 'Analgésico y antipirético de venta libre.', 1.25, 1.50, 120, 'PARA-001', true),
  ('Ibuprofeno 400mg x30', 'ibuprofeno-400mg', 'Antiinflamatorio no esteroideo.', 2.10, 2.60, 80, 'IBU-001', true),
  ('Vitamina C 1000mg x30', 'vitamina-c-1000mg', 'Suplemento de vitamina C con zinc.', 4.50, 5.50, 60, 'VITC-001', true),
  ('Gel Antibacterial 70% x250ml', 'gel-antibacterial', 'Gel antibacterial con glicerina.', 1.80, 2.20, 200, 'GEL-001', true),
  ('Toallitas Húmedas x80', 'toallitas-humedas', 'Toallitas húmedas para bebé.', 3.20, 3.90, 90, 'TOAL-001', true)
) as p(name, slug, description, base_price_usd, compare_at_price_usd, stock, sku, is_featured)
where t.slug = 'farmacia-demo'
  and c.slug = case
    when p.slug in ('paracetamol-500mg', 'ibuprofeno-400mg') then 'medicamentos'
    when p.slug in ('vitamina-c-1000mg', 'gel-antibacterial') then 'cuidado-personal'
    else 'bebe-y-mama'
  end
on conflict (tenant_id, slug) do nothing;

-- ---------- Demo payment methods ----------
insert into public.payment_methods (tenant_id, type, label, details, sort)
select t.id, pm.type, pm.label, pm.details, pm.sort
from public.tenants t
cross join (values
  ('pago_movil'::public.payment_type, 'Pago Móvil', '{"banco": "Banesco", "telefono": "0412-1234567", "cedula": "V-12345678"}'::jsonb, 1),
  ('transferencia'::public.payment_type, 'Transferencia Nacional', '{"banco": "Mercantil", "cuenta": "0105-0123-45-1234567890", "titular": "Farmacia Demo"}'::jsonb, 2),
  ('binance'::public.payment_type, 'Binance', '{"email": "farmacia@demo.com", "usuario": "farmaciademo"}'::jsonb, 3)
) as pm(type, label, details, sort)
where t.slug = 'farmacia-demo'
on conflict (tenant_id, type) do nothing;

-- ---------- Demo subscription ----------
insert into public.subscriptions (tenant_id, plan_id, period_start, period_end, amount_usd, status)
select t.id, t.plan_id, date_trunc('month', now())::date, (date_trunc('month', now()) + interval '1 month')::date, p.price_monthly_usd, 'activa'
from public.tenants t
join public.plans p on p.id = t.plan_id
where t.slug = 'farmacia-demo'
on conflict do nothing;
