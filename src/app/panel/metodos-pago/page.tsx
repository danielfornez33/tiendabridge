"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Select, Switch, Label } from "@/components/ui";

const METHOD_TYPES = [
  { id: "pago_movil", label: "Pago Móvil" },
  { id: "transferencia", label: "Transferencia" },
  { id: "binance", label: "Binance (USDT)" },
  { id: "zelle", label: "Zelle" },
  { id: "paypal", label: "PayPal" },
  { id: "zinli", label: "Zinli" },
];

const DETAIL_FIELDS: Record<string, string[]> = {
  pago_movil: ["bank", "phone", "id_number", "holder"],
  transferencia: ["bank", "account", "holder"],
  binance: ["email", "holder"],
  zelle: ["email", "holder"],
  paypal: ["email", "holder"],
  zinli: ["email", "phone", "holder"],
};

const FIELD_LABELS: Record<string, string> = {
  bank: "Banco",
  phone: "Teléfono",
  id_number: "Cédula / RIF",
  holder: "Titular",
  account: "Número de cuenta",
  email: "Correo",
};

export default function MetodosPagoPage() {
  const { toast } = useToast();
  const [methods, setMethods] = useState<any[]>([]);
  const [type, setType] = useState("pago_movil");
  const [details, setDetails] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch("/api/dashboard/payment-methods");
    const data = await res.json();
    setMethods(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const next: Record<string, string> = {};
    DETAIL_FIELDS[type]?.forEach((k) => (next[k] = details[k] ?? ""));
    setDetails(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = DETAIL_FIELDS[type].filter((k) => !details[k]?.trim());
    if (missing.length) {
      toast("Completa todos los campos", "error");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/dashboard/payment-methods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        label: METHOD_TYPES.find((m) => m.id === type)?.label ?? type,
        details,
        is_active: true,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo guardar", "error");
      return;
    }
    toast("Método de pago agregado");
    setDetails({});
    load();
  };

  const toggleActive = async (id: string, is_active: boolean) => {
    const res = await fetch(`/api/dashboard/payment-methods/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active }),
    });
    if (res.ok) load();
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar método de pago?")) return;
    const res = await fetch(`/api/dashboard/payment-methods/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Método eliminado");
      load();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Agregar método</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="space-y-4">
            <Field label="Tipo">
              <Select value={type} onChange={(e) => setType(e.target.value)}>
                {METHOD_TYPES.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </Select>
            </Field>
            {DETAIL_FIELDS[type].map((k) => (
              <Field key={k} label={FIELD_LABELS[k]}>
                <Input
                  value={details[k] ?? ""}
                  onChange={(e) => setDetails({ ...details, [k]: e.target.value })}
                  placeholder={FIELD_LABELS[k]}
                />
              </Field>
            ))}
            <Button type="submit" loading={saving}>Agregar</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Métodos activos ({methods.length})</CardTitle></CardHeader>
        <CardContent>
          {methods.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Agrega métodos de pago para que tus clientes puedan pagar.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {methods.map((m: any) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-800">{m.label}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {Object.entries(m.details ?? {}).map(([k, v]) => (
                        <span key={k} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                          {FIELD_LABELS[k] ?? k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={m.is_active} onCheckedChange={(v) => toggleActive(m.id, v)} />
                    <Button size="sm" variant="danger" onClick={() => remove(m.id)}>Eliminar</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
