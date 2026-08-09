"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { formatUSD, formatVED } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useToast } from "@/components/toast";
import { Button, Field, Input, Textarea, Select } from "@/components/ui";

interface TenantInfo {
  slug: string;
  name: string;
  mode: "whatsapp" | "ecommerce";
  whatsapp_number?: string | null;
  rabbit_enabled: boolean;
  rate_source: string;
  currency_symbol?: string;
  payment_instructions?: string | null;
  address?: string | null;
}

interface PaymentMethod {
  id: string;
  type: string;
  label: string;
  details: Record<string, string>;
}

interface Rates {
  bcv_usd: number;
  bcv_eur: number;
  binance_usdt: number;
}

const RATE_LABELS: Record<string, string> = {
  bcv_usd: "BCV USD",
  bcv_eur: "BCV EUR",
  binance_usdt: "Binance USDT",
};

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const slug = params.slug as string;

  const { items, subtotalUsd, clear } = useCart();

  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [rates, setRates] = useState<Rates | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_address: "",
    customer_notes: "",
    delivery_method: "pickup" as "pickup" | "delivery",
  });
  const [vehicle, setVehicle] = useState("motorcycle");
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [paymentType, setPaymentType] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [proof, setProof] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/storefront/${slug}`).then((r) => r.json()),
      fetch(`/api/storefront/${slug}/payment-methods`).then((r) => r.json()).catch(() => []),
      fetch("/api/rates").then((r) => r.json()).catch(() => null),
    ]).then(([t, pm, rt]) => {
      setTenant(t);
      setPaymentMethods(Array.isArray(pm) ? pm : []);
      setRates(rt);
      if (Array.isArray(pm) && pm.length > 0) setPaymentType(pm[0].type);
      setLoading(false);
    });
  }, [slug]);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const quoteDelivery = async () => {
    if (!form.customer_address.trim()) {
      toast("Ingresa la dirección para cotizar", "error");
      return;
    }
    setQuoting(true);
    try {
      const res = await fetch("/api/rabbit/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, vehicle_type: vehicle, lat: null, lng: null }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "No se pudo cotizar", "error");
      } else {
        setDeliveryFee(Number(data.fare_usd ?? 0));
        toast(`Envío: ${formatUSD(Number(data.fare_usd ?? 0))}`);
      }
    } catch {
      toast("No se pudo cotizar el envío", "error");
    } finally {
      setQuoting(false);
    }
  };

  const uploadProof = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) setProof(data.url);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customer_name.trim() || !form.customer_phone.trim()) {
      toast("Completa tu nombre y teléfono", "error");
      return;
    }
    if (form.delivery_method === "delivery" && !form.customer_address.trim()) {
      toast("Ingresa la dirección de entrega", "error");
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        items,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        customer_address: form.customer_address || null,
        customer_notes: form.customer_notes || null,
        delivery_method: form.delivery_method,
        delivery_fee_usd: deliveryFee,
        delivery_details:
          form.delivery_method === "delivery"
            ? { vehicle_type: vehicle, rabbit_fare_usd: deliveryFee }
            : {},
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSubmitting(false);
      toast(data.error || "No se pudo crear el pedido", "error");
      return;
    }

    clear();

    if (tenant?.mode === "whatsapp") {
      const rate = data.rate_value ?? rates?.bcv_usd ?? 0;
      const lines = [
        `*Pedido ${data.order_number} - ${tenant?.name}*`,
        "",
        ...items.map(
          (it) =>
            `- ${it.name}${it.variant_name ? ` (${it.variant_name})` : ""} x${it.qty} = USD ${(it.price_usd * it.qty).toFixed(2)}`,
        ),
        "",
        form.delivery_method === "delivery"
          ? `*Envío: USD ${(deliveryFee ?? 0).toFixed(2)}*`
          : "*Retiro en tienda*",
        `*Total: USD ${data.total_usd.toFixed(2)}*`,
        rate > 0 ? `*Total en Bs: ${(data.total_usd * rate).toFixed(2)}*` : "",
        "",
        `Nombre: ${form.customer_name}`,
        `Teléfono: ${form.customer_phone}`,
        form.customer_address ? `Dirección: ${form.customer_address}` : "",
        form.customer_notes ? `Notas: ${form.customer_notes}` : "",
        "",
        `Puedes confirmar el pago aquí: ${window.location.origin}/s/${slug}/pedido/${data.order_number}`,
      ].filter(Boolean);
      window.open(`https://wa.me/${(tenant?.whatsapp_number ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
      router.push(`/s/${slug}/pedido/${data.order_number}`);
    } else {
      router.push(`/s/${slug}/pedido/${data.order_number}`);
    }
  };

  if (loading) return <p className="py-20 text-center text-sm text-slate-500">Cargando…</p>;

  const rate = tenant?.rate_source ? rates?.[tenant.rate_source as keyof Rates] ?? 0 : 0;
  const totalUsd = subtotalUsd() + deliveryFee;

  const isEcommerce = tenant?.mode === "ecommerce";

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/s/${slug}/carrito`} className="text-sm text-slate-500 hover:text-slate-900">
        ← Volver al carrito
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold text-slate-900">Finalizar pedido</h1>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center">
          <p className="text-sm text-slate-500">Tu carrito está vacío.</p>
          <Link href={`/s/${slug}`} className="mt-4 inline-block text-sm font-medium text-teal-700">
            Ver catálogo
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 font-semibold text-slate-800">Resumen ({items.length})</p>
            <ul className="space-y-2 text-sm">
              {items.map((it) => (
                <li key={`${it.product_id}:${it.variant_id ?? ""}`} className="flex justify-between">
                  <span className="text-slate-600">
                    {it.name}
                    {it.variant_name ? ` (${it.variant_name})` : ""} × {it.qty}
                  </span>
                  <span className="font-medium">{formatUSD(it.price_usd * it.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatUSD(subtotalUsd())}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Envío</span>
                <span>{deliveryFee > 0 ? formatUSD(deliveryFee) : "—"}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span>
                  {formatUSD(totalUsd)}
                  {rate > 0 && (
                    <span className="ml-2 text-sm font-normal text-slate-500">
                      ({formatVED(totalUsd * rate, tenant?.currency_symbol || "Bs")})
                    </span>
                  )}
                </span>
              </div>
              {rate > 0 && (
                <p className="text-xs text-slate-400">Tasa {RATE_LABELS[tenant?.rate_source ?? "bcv_usd"]}: {rate.toFixed(2)}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <p className="font-semibold text-slate-800">Tus datos</p>
            <Field label="Nombre completo">
              <Input required value={form.customer_name} onChange={(e) => set("customer_name", e.target.value)} />
            </Field>
            <Field label="Teléfono (WhatsApp)">
              <Input required value={form.customer_phone} onChange={(e) => set("customer_phone", e.target.value)} placeholder="+584241234567" />
            </Field>
            <Field label="Notas (opcional)">
              <Textarea value={form.customer_notes} onChange={(e) => set("customer_notes", e.target.value)} />
            </Field>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <p className="font-semibold text-slate-800">Entrega</p>
            <Select value={form.delivery_method} onChange={(e) => set("delivery_method", e.target.value)}>
              <option value="pickup">Retiro en tienda</option>
              {tenant?.rabbit_enabled && <option value="delivery">Delivery</option>}
            </Select>

            {form.delivery_method === "delivery" ? (
              <>
                <Field label="Dirección de entrega">
                  <Input value={form.customer_address} onChange={(e) => set("customer_address", e.target.value)} />
                </Field>
                <Field label="Vehículo">
                  <Select value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
                    <option value="bicycle">Bicicleta</option>
                    <option value="motorcycle">Moto</option>
                    <option value="car">Automóvil</option>
                    <option value="van">Camioneta</option>
                  </Select>
                </Field>
                <Button type="button" variant="outline" onClick={quoteDelivery} loading={quoting}>
                  Cotizar envío
                </Button>
                {deliveryFee > 0 && (
                  <p className="text-sm font-medium text-slate-700">
                    Envío estimado: {formatUSD(deliveryFee)}
                  </p>
                )}
              </>
            ) : (
              <Field label="Dirección de la tienda (opcional)">
                <Input value={form.customer_address} onChange={(e) => set("customer_address", e.target.value)} />
              </Field>
            )}
          </div>

          {isEcommerce && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
              <p className="font-semibold text-slate-800">Método de pago</p>
              {tenant?.payment_instructions && (
                <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{tenant.payment_instructions}</p>
              )}
              {paymentMethods.length > 0 ? (
                <>
                  <Select value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
                    {paymentMethods.map((m) => (
                      <option key={m.id} value={m.type}>{m.label}</option>
                    ))}
                  </Select>
                  {paymentMethods.find((m) => m.type === paymentType) && (
                    <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                      {Object.entries(paymentMethods.find((m) => m.type === paymentType)!.details).map(([k, v]) => (
                        <p key={k}><span className="font-medium capitalize">{k}:</span> {String(v)}</p>
                      ))}
                    </div>
                  )}
                  <Field label="N° de referencia del pago">
                    <Input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} />
                  </Field>
                  <div>
                    <p className="mb-1 block text-sm font-medium text-slate-700">Comprobante</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadProof(f);
                      }}
                      className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-teal-700 hover:file:bg-teal-100"
                    />
                    {proof && <img src={proof} alt="" className="mt-2 h-24 rounded-lg object-cover" />}
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">La tienda aún no configura métodos de pago.</p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 pb-4">
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              {isEcommerce ? "Confirmar pedido y pago" : "Confirmar pedido por WhatsApp"}
            </Button>
            <p className="text-center text-xs text-slate-400">
              {isEcommerce
                ? "Tu pedido se marcará como “por verificar” hasta que la farmacia confirme el pago."
                : "Se abrirá WhatsApp con el resumen de tu pedido para confirmarlo con la farmacia."}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
