"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Select, Field, Badge } from "@/components/ui";
import { useToast } from "@/components/toast";
import { STORE_TEMPLATES } from "@/lib/constants";

export default function FarmaciaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id as string;

  const [tenant, setTenant] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/tenants/${id}`)
      .then((r) => r.json())
      .then(setTenant)
      .catch(() => {});
    fetch("/api/admin/plans?include_inactive=true")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setPlans(d))
      .catch(() => {});
    fetch(`/api/admin/tenants/${id}/domains`)
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setDomains(d))
      .catch(() => {});
  }, [id]);

  if (!tenant) {
    return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;
  }

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/admin/tenants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: tenant.name,
        plan_id: tenant.plan_id,
        status: tenant.status,
        mode: tenant.mode,
        template: tenant.template,
        whatsapp_number: tenant.whatsapp_number,
        rabbit_enabled: tenant.rabbit_enabled,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Error al guardar", "error");
    } else {
      toast("Cambios guardados");
    }
  };

  const removeTenant = async () => {
    if (!confirm("¿Eliminar esta farmacia? Esta acción no se puede deshacer.")) return;
    const res = await fetch(`/api/admin/tenants/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Farmacia eliminada");
      router.push("/admin/farmacias");
    } else {
      toast("No se pudo eliminar", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{tenant.name}</h2>
          <p className="text-sm text-slate-500">/ {tenant.slug}</p>
        </div>
        <Badge className={tenant.status === "activa" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}>
          {tenant.status}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuración general</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre">
            <Input value={tenant.name} onChange={(e) => setTenant({ ...tenant, name: e.target.value })} />
          </Field>
          <Field label="Plan">
            <Select value={tenant.plan_id ?? ""} onChange={(e) => setTenant({ ...tenant, plan_id: e.target.value || null })}>
              <option value="">Sin plan</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ${p.price_monthly_usd}/mes
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Estado">
            <Select value={tenant.status} onChange={(e) => setTenant({ ...tenant, status: e.target.value })}>
              <option value="activa">Activa</option>
              <option value="suspendida">Suspendida</option>
            </Select>
          </Field>
          <Field label="Modo">
            <Select value={tenant.mode} onChange={(e) => setTenant({ ...tenant, mode: e.target.value })}>
              <option value="whatsapp">Modo WhatsApp</option>
              <option value="ecommerce">Full E-commerce</option>
            </Select>
          </Field>
          <Field label="Plantilla">
            <Select value={tenant.template} onChange={(e) => setTenant({ ...tenant, template: e.target.value })}>
              {STORE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="WhatsApp">
            <Input
              value={tenant.whatsapp_number ?? ""}
              onChange={(e) => setTenant({ ...tenant, whatsapp_number: e.target.value })}
            />
          </Field>
          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={tenant.rabbit_enabled}
              onChange={(e) => setTenant({ ...tenant, rabbit_enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            <label className="text-sm text-slate-700">Delivery con Rabbit habilitado</label>
          </div>
        </CardContent>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <Button variant="danger" onClick={removeTenant}>
            Eliminar
          </Button>
          <Button onClick={save} loading={saving}>
            Guardar cambios
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dominios</CardTitle>
        </CardHeader>
        <CardContent>
          {domains.length === 0 ? (
            <p className="text-sm text-slate-500">Sin dominios registrados.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {domains.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-slate-800">{d.domain}</span>
                    <Badge className="ml-2 bg-slate-100 text-slate-600">{d.type}</Badge>
                    {d.is_primary && <Badge className="ml-1 bg-teal-100 text-teal-800">principal</Badge>}
                  </div>
                  <Badge className={d.verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}>
                    {d.verified ? "Verificado" : "Pendiente"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
