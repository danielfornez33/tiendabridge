"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/toast";
import { Card, Badge, Button, Select, Input } from "@/components/ui";
import { formatUSD } from "@/lib/utils";

const STATUS_BADGE: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  por_verificar: "bg-violet-100 text-violet-700",
  pagado: "bg-emerald-100 text-emerald-800",
  despachado: "bg-teal-100 text-teal-800",
  cancelado: "bg-red-100 text-red-700",
};

export default function PedidosPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    const res = await fetch(`/api/dashboard/orders${params.toString() ? `?${params}` : ""}`);
    const data = await res.json();
    setOrders(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(load, q === "" ? 0 : 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-48">
          <option value="">Todos los estados</option>
          {Object.keys(STATUS_BADGE).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por #pedido o cliente…"
          className="w-64"
        />
      </div>

      <Card>
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">Cargando…</p>
        ) : orders.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">Sin pedidos.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {orders.map((o: any) => (
              <li key={o.id}>
                <Link href={`/panel/pedidos/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">#{o.order_number}</p>
                    <p className="truncate text-sm text-slate-500">{o.customer_name}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-400">
                      {new Date(o.created_at).toLocaleDateString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="font-semibold text-slate-900">{formatUSD(Number(o.total_usd))}</span>
                    <Badge className={STATUS_BADGE[o.status] ?? ""}>{o.status}</Badge>
                    {o.rabbit_order_number && (
                      <Badge className="bg-blue-100 text-blue-700">Rabbit</Badge>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
