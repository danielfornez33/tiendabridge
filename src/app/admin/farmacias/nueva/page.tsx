"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Select, Label } from "@/components/ui";
import { useToast } from "@/components/toast";
import { STORE_TEMPLATES } from "@/lib/constants";

export default function NuevaFarmaciaPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: "",
    email: "",
    full_name: "",
    plan_id: "",
    mode: "whatsapp",
    template: "minimal",
    whatsapp_number: "",
    create_subdomain: true,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ email: string; password: string; subdomain: string | null } | null>(null);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, plan_id: form.plan_id || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "No se pudo crear la farmacia", "error");
        return;
      }
      setResult(data.credentials);
      toast("Farmacia creada correctamente");
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" /> Farmacia creada
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Guarda estas credenciales. Son la única vez que se mostrarán.
          </p>
          <div className="rounded-lg bg-slate-50 p-4 text-sm">
            <p className="flex justify-between border-b border-slate-200 py-2">
              <span className="text-slate-500">Usuario (email)</span>
              <span className="font-mono font-medium text-slate-900">{result.email}</span>
            </p>
            <p className="flex justify-between py-2">
              <span className="text-slate-500">Contraseña</span>
              <span className="font-mono font-medium text-slate-900">{result.password}</span>
            </p>
            {result.subdomain && (
              <p className="flex justify-between py-2">
                <span className="text-slate-500">Tienda</span>
                <span className="font-medium text-slate-900">{result.subdomain}</span>
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push("/admin/farmacias")}>
              Volver al listado
            </Button>
            <Button onClick={() => router.push("/admin")}>Ir a métricas</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos de la farmacia</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre de la farmacia">
            <Input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Farmacia Nueva Era"
            />
          </Field>
          <Field label="Nombre del administrador">
            <Input
              required
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
              placeholder="María Pérez"
            />
          </Field>
          <Field label="Correo de acceso">
            <Input
              required
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="admin@farmacianuevaera.com"
            />
          </Field>
          <Field label="Teléfono WhatsApp">
            <Input
              value={form.whatsapp_number}
              onChange={(e) => set("whatsapp_number", e.target.value)}
              placeholder="584121234567"
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Plan y configuración inicial</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Plan de suscripción">
            <PlanSelect value={form.plan_id} onChange={(v) => set("plan_id", v)} />
          </Field>
          <Field label="Modo de operación">
            <Select value={form.mode} onChange={(e) => set("mode", e.target.value)}>
              <option value="whatsapp">Modo WhatsApp</option>
              <option value="ecommerce">Full E-commerce</option>
            </Select>
          </Field>
          <Field label="Plantilla inicial">
            <Select value={form.template} onChange={(e) => set("template", e.target.value)}>
              {STORE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <Label>Subdominio</Label>
            <label className="mt-1 flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.create_subdomain}
                onChange={(e) => set("create_subdomain", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Crear subdominio automáticamente
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          Crear farmacia y generar credenciales
        </Button>
      </div>
    </form>
  );
}

function PlanSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [plans, setPlans] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/admin/plans")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setPlans(d))
      .catch(() => {});
  }, []);
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Sin plan</option>
      {plans.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} — ${p.price_monthly_usd}/mes
        </option>
      ))}
    </Select>
  );
}
