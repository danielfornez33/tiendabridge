"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui";
import { formatUSD, formatVED } from "@/lib/utils";

const STATUS_BADGE: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  por_verificar: "bg-violet-100 text-violet-700",
  pagado: "bg-emerald-100 text-emerald-800",
  despachado: "bg-teal-100 text-teal-800",
  cancelado: "bg-red-100 text-red-700",
};

const DELIVERY_BADGE: Record<string, string> = {
  buscando: "bg-amber-100 text-amber-800",
  asignado: "bg-blue-100 text-blue-700",
  en_origen: "bg-violet-100 text-violet-700",
  en_camino: "bg-teal-100 text-teal-800",
  entregado: "bg-emerald-100 text-emerald-800",
  fallido: "bg-red-100 text-red-700",
};

const NEXT_ACTIONS: Record<string, { status: string; label: string; tone: "primary" | "outline" | "danger" }[]> = {
  pendiente: [
    { status: "por_verificar", label: "Marcar por verificar pago", tone: "outline" },
    { status: "pagado", label: "Marcar pagado", tone: "primary" },
    { status: "cancelado", label: "Cancelar pedido", tone: "danger" },
  ],
  por_verificar: [
    { status: "pagado", label: "Confirmar pago", tone: "primary" },
    { status: "cancelado", label: "Cancelar pedido", tone: "danger" },
  ],
  pagado: [
    { status: "despachado", label: "Despachar", tone: "primary" },
    { status: "cancelado", label: "Cancelar pedido", tone: "danger" },
  ],
  despachado: [{ status: "cancelado", label: "Cancelar pedido", tone: "danger" }],
  cancelado: [],
};

export default function PedidoDetallePage() {
  const params = useParams();
  const { toast } = useToast();
  const id = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    const res = await fetch(`/api/dashboard/orders/${id}`);
    const data = await res.json();
    if (res.ok) setOrder(data);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!order) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  const setStatus = async (status: string) => {
    setUpdating(true);
    const res = await fetch(`/api/dashboard/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    setUpdating(false);
    if (!res.ok) {
      toast(data.error || "No se pudo actualizar", "error");
      return;
    }
    toast(data.delivery_created ? "Pedido pagado y envío creado en Rabbit" : "Estado actualizado");
    if (data.rabbit_error) toast(data.rabbit_error, "error");
    load();
  };

  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pedido #{order.order_number}</h2>
          <p className="text-sm text-slate-500">
            {new Date(order.created_at).toLocaleString("es", { dateStyle: "long", timeStyle: "short" })} · vía {order.source}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={STATUS_BADGE[order.status] ?? ""}>{order.status}</Badge>
          {order.delivery_status && (
            <Badge className={DELIVERY_BADGE[order.delivery_status] ?? ""}>delivery: {order.delivery_status}</Badge>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {NEXT_ACTIONS[order.status]?.map((a) => (
          <Button
            key={a.status}
            variant={a.tone}
            loading={updating}
            onClick={() => setStatus(a.status)}
          >
            {a.label}
          </Button>
        ))}
        {NEXT_ACTIONS[order.status]?.length === 0 && (
          <p className="text-sm text-slate-400">Este pedido está cerrado.</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>Productos</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {items.map((it: any, i: number) => (
                  <li key={i} className="flex items-center gap-3">
                    {it.image ? (
                      <img src={it.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">💊</div>
                    )}
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{it.name}</p>
                      {it.variant_name && <p className="text-xs text-slate-400">{it.variant_name}</p>}
                      <p className="text-xs text-slate-400">x{it.qty}</p>
                    </div>
                    <span className="font-medium text-slate-800">{formatUSD(it.price_usd * it.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatUSD(Number(order.subtotal_usd ?? 0))}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Envío</span>
                  <span>{Number(order.delivery_fee_usd) > 0 ? formatUSD(Number(order.delivery_fee_usd)) : "Gratis"}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Total</span>
                  <span>
                    {formatUSD(Number(order.total_usd ?? 0))}
                    {order.total_ved != null && (
                      <span className="ml-2 text-sm font-normal text-slate-500">
                        ({formatVED(Number(order.total_ved))})
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {order.payment_proof_url && (
            <Card>
              <CardHeader><CardTitle>Comprobante de pago</CardTitle></CardHeader>
              <CardContent>
                <a href={order.payment_proof_url} target="_blank" rel="noreferrer">
                  <img src={order.payment_proof_url} alt="Comprobante" className="max-h-72 rounded-lg border border-slate-200" />
                </a>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Cliente</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-medium text-slate-800">{order.customer_name}</p>
              <p className="text-slate-600">{order.customer_phone}</p>
              {order.customer_address && <p className="text-slate-600">📍 {order.customer_address}</p>}
              {order.customer_notes && (
                <p className="rounded-lg bg-slate-50 p-2 text-slate-600">{order.customer_notes}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Pago</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Método</span>
                <span className="font-medium text-slate-800">{order.payment_method ?? "—"}</span>
              </div>
              {order.payment_reference && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Referencia</span>
                  <span className="font-medium text-slate-800">{order.payment_reference}</span>
                </div>
              )}
              {order.rate_value && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Tasa ({order.rate_source})</span>
                  <span className="font-medium text-slate-800">{Number(order.rate_value).toFixed(2)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {order.rabbit_order_number && (
            <Card>
              <CardHeader><CardTitle>Rabbit Delivery</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Envío</span>
                  <span className="font-medium text-slate-800">#{order.rabbit_order_number}</span>
                </div>
                {order.tracking_url && (
                  <a
                    href={order.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800"
                  >
                    Ver seguimiento
                  </a>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
