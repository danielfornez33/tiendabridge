"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea, Select, Switch, Label, Badge } from "@/components/ui";

export default function ConfiguracionPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch("/api/dashboard/settings");
    const data = await res.json();
    setForm(data);
  };

  useEffect(() => {
    load();
  }, []);

  if (!form) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    const res = await fetch("/api/dashboard/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        description: form.description,
        mode: form.mode,
        template: form.template,
        rate_source: form.rate_source,
        whatsapp_number: form.whatsapp_number,
        logo_url: form.logo_url,
        cover_color: form.cover_color,
        currency_symbol: form.currency_symbol,
        address: form.address,
        payment_instructions: form.payment_instructions,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo guardar", "error");
    } else {
      toast("Configuración guardada");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Información de la tienda</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre de la farmacia">
            <Input required value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="WhatsApp (con código de país)">
            <Input value={form.whatsapp_number ?? ""} onChange={(e) => set("whatsapp_number", e.target.value)} placeholder="+584241234567" />
          </Field>
          <Field label="Color de portada" hint="Usado en tu tienda">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.cover_color ?? "#0f766e"}
                onChange={(e) => set("cover_color", e.target.value)}
                className="h-10 w-14 rounded border border-slate-300"
              />
              <Input value={form.cover_color ?? ""} onChange={(e) => set("cover_color", e.target.value)} className="w-32" />
            </div>
          </Field>
          <Field label="URL del logo">
            <Input value={form.logo_url ?? ""} onChange={(e) => set("logo_url", e.target.value)} placeholder="https://…" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Dirección">
              <Input value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Instrucciones de pago (se muestran al cliente)">
              <Textarea value={form.payment_instructions ?? ""} onChange={(e) => set("payment_instructions", e.target.value)} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferencias</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Modo de venta" hint="E-commerce: checkout completo en la web">
            <Select value={form.mode} onChange={(e) => set("mode", e.target.value)}>
              <option value="whatsapp">WhatsApp (pedido por chat)</option>
              <option value="ecommerce">E-commerce</option>
            </Select>
          </Field>
          <Field label="Plantilla">
            <Select value={form.template} onChange={(e) => set("template", e.target.value)}>
              {["minimal", "corporate", "deals", "appmobile", "catalog"].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Fuente de tasa de cambio">
            <Select value={form.rate_source} onChange={(e) => set("rate_source", e.target.value)}>
              <option value="bcv_usd">BCV USD</option>
              <option value="bcv_eur">BCV EUR</option>
              <option value="binance_usdt">Binance USDT</option>
            </Select>
          </Field>
          <Field label="Símbolo de moneda">
            <Input value={form.currency_symbol ?? "Bs"} onChange={(e) => set("currency_symbol", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Suscripción</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800">{form.plans?.name ?? "Sin plan"}</p>
              <p className="text-sm text-slate-500">
                {form.plans ? `${form.plans.price_monthly_usd} USD/mes` : "Contacta al administrador para asignar un plan."}
              </p>
            </div>
            <Badge className="bg-slate-100 text-slate-600">{form.mode === "ecommerce" ? "E-commerce" : "WhatsApp"}</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>Guardar configuración</Button>
      </div>
    </div>
  );
}
