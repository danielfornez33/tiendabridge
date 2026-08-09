"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { formatUSD, formatVED } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Button, Select, Input } from "@/components/ui";
import { DELIVERY_STATUSES } from "@/lib/constants";

interface OrderInfo {
  order_number: string;
  status: string;
  delivery_status?: string | null;
  total_usd: number;
  total_ved?: number | null;
  rate_value?: number | null;
  rate_source?: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
  payment_proof_url?: string | null;
  tracking_url?: string | null;
  rabbit_order_number?: string | null;
  customer_name: string;
  items: any[];
  created_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  pendiente: "Pedido recibido",
  por_verificar: "Pago en verificación",
  pagado: "Pago confirmado",
  despachado: "En camino",
  cancelado: "Cancelado",
};

const STEP_ORDER = ["pendiente", "por_verificar", "pagado", "despachado"];

export default function PedidoPage() {
  const params = useParams();
  const { toast } = useToast();
  const slug = params.slug as string;
  const orderNumber = params.orderNumber as string;

  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [paymentType, setPaymentType] = useState("pago_movil");
  const [paymentReference, setPaymentReference] = useState("");
  const [proof, setProof] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [reporting, setReporting] = useState(false);
  const [tenantMode, setTenantMode] = useState<string>("whatsapp");

  const load = async () => {
    const [orderRes, pmRes, tRes] = await Promise.all([
      fetch(`/api/storefront/${slug}/orders/${orderNumber}`).then((r) => r.json()),
      fetch(`/api/storefront/${slug}/payment-methods`).then((r) => r.json()).catch(() => []),
      fetch(`/api/storefront/${slug}`).then((r) => r.json()).catch(() => null),
    ]);
    setOrder(orderRes);
    setPaymentMethods(Array.isArray(pmRes) ? pmRes : []);
    setTenantMode(tRes?.mode ?? "whatsapp");
    if (Array.isArray(pmRes) && pmRes.length > 0) setPaymentType(pmRes[0].type);
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 15000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, orderNumber]);

  if (!order) return <p className="py-20 text-center text-sm text-slate-500">Buscando pedido…</p>;

  const uploadProof = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) setProof(data.url);
  };

  const reportPayment = async () => {
    if (!paymentReference.trim()) {
      toast("Ingresa el número de referencia", "error");
      return;
    }
    setReporting(true);
    const res = await fetch("/api/orders/report-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        order_number: order.order_number,
        payment_method: paymentType,
        payment_reference: paymentReference.trim(),
        proof_file: proof || undefined,
      }),
    });
    setReporting(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo reportar el pago", "error");
      return;
    }
    toast("Pago reportado. La farmacia lo confirmará.");
    setPaymentReference("");
    load();
  };

  const canReport = order.status === "pendiente" || order.status === "por_verificar";

  const deliveryLabel = order.delivery_status
    ? DELIVERY_STATUSES.find((d) => d.id === order.delivery_status)?.label ?? order.delivery_status
    : null;

  return (
    <div className="mx-auto max-w-xl">
      <Link href={`/s/${slug}`} className="text-sm text-slate-500 hover:text-slate-900">
        ← Volver a la tienda
      </Link>

      <h1 className="mt-3 text-2xl font-bold text-slate-900">
        {order.customer_name.split(" ")[0]}, tu pedido{" "}
        <span className="text-teal-700">#{order.order_number}</span>
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {new Date(order.created_at).toLocaleString("es", { dateStyle: "long", timeStyle: "short" })}
      </p>

      {/* Progress */}
      {order.status !== "cancelado" ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            {STEP_ORDER.map((step, i) => {
              const currentIdx = STEP_ORDER.indexOf(order.status);
              const done = i <= currentIdx;
              return (
                <div key={step} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className={
                      done
                        ? "flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white"
                        : "flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-400"
                    }
                  >
                    {i + 1}
                  </div>
                  <span className={done ? "text-center text-[10px] font-medium text-teal-700" : "text-center text-[10px] text-slate-400"}>
                    {STATUS_LABELS[step]}
                  </span>
                </div>
              );
            })}
          </div>
          {deliveryLabel && (
            <p className="mt-4 rounded-lg bg-blue-50 p-2 text-center text-sm text-blue-700">
              🛵 {deliveryLabel}
            </p>
          )}
          {order.tracking_url && (
            <a
              href={order.tracking_url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 block rounded-lg bg-teal-700 p-2.5 text-center text-sm font-medium text-white hover:bg-teal-800"
            >
              Seguir mi envío en vivo
            </a>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm font-medium text-red-700">
          Este pedido fue cancelado.
        </div>
      )}

      {/* Items */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
        <ul className="space-y-2 text-sm">
          {order.items?.map((it: any, i: number) => (
            <li key={i} className="flex justify-between">
              <span className="text-slate-600">
                {it.name}
                {it.variant_name ? ` (${it.variant_name})` : ""} × {it.qty}
              </span>
              <span className="font-medium">{formatUSD(it.price_usd * it.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
          <span>Total</span>
          <span>
            {formatUSD(order.total_usd)}
            {order.total_ved != null && (
              <span className="ml-2 text-sm font-normal text-slate-500">
                ({formatVED(Number(order.total_ved))})
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Payment report */}
      {canReport && tenantMode === "ecommerce" && paymentMethods.length > 0 && (
        <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-800">Reportar pago realizado</p>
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
          <Input
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="N° de referencia del pago"
          />
          <div>
            <p className="mb-1 block text-sm font-medium text-slate-700">Comprobante (foto)</p>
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
          <Button onClick={reportPayment} loading={reporting} className="w-full">
            Reportar pago
          </Button>
        </div>
      )}

      {canReport && tenantMode === "whatsapp" && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-center text-sm text-amber-800">
          Ya enviamos tu pedido por WhatsApp a la farmacia. Te contactarán para coordinar el pago y la entrega.
        </p>
      )}
    </div>
  );
}
