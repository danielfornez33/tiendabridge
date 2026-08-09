"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Select, Badge } from "@/components/ui";

export default function DominiosPage() {
  const { toast } = useToast();
  const [domains, setDomains] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ tenant_id: "", domain: "", type: "custom", is_primary: false });

  const load = async () => {
    const [dRes, tRes] = await Promise.all([
      fetch("/api/admin/domains").then((r) => r.json()),
      fetch("/api/admin/tenants?all=1").then((r) => r.json()).catch(() => []),
    ]);
    setDomains(Array.isArray(dRes) ? dRes : []);
    setTenants(Array.isArray(tRes) ? tRes : []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.tenant_id || !form.domain) {
      toast("Completa la farmacia y el dominio", "error");
      return;
    }
    const res = await fetch("/api/admin/domains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo registrar", "error");
      return;
    }
    toast("Dominio registrado");
    setForm({ tenant_id: "", domain: "", type: "custom", is_primary: false });
    load();
  };

  const toggleVerified = async (id: string, verified: boolean) => {
    const res = await fetch(`/api/admin/domains/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verified }),
    });
    if (res.ok) {
      toast("Estado actualizado");
      load();
    }
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar dominio?")) return;
    const res = await fetch(`/api/admin/domains/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Dominio eliminado");
      load();
    }
  };

  if (loading) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Registrar dominio</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={add} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Field label="Farmacia">
                <Select value={form.tenant_id} onChange={(e) => setForm({ ...form, tenant_id: e.target.value })}>
                  <option value="">Seleccionar…</option>
                  {tenants.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="lg:col-span-2">
              <Field label="Dominio">
                <Input
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                  placeholder="www.farmacia1.com"
                />
              </Field>
            </div>
            <div>
              <Field label="Tipo">
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="custom">Dominio propio</option>
                  <option value="subdomain">Subdominio</option>
                </Select>
              </Field>
            </div>
            <div className="flex items-end gap-3 lg:col-span-5">
              <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_primary}
                  onChange={(e) => setForm({ ...form, is_primary: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Dominio principal
              </label>
              <Button type="submit">Registrar</Button>
            </div>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            Los dominios propios requieren verificación (configuración DNS). Los subdominios se verifican automáticamente.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dominios registrados ({domains.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {domains.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Sin dominios registrados.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {domains.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-900">{d.domain}</p>
                    <div className="mt-1 flex gap-1.5">
                      <Badge className="bg-slate-100 text-slate-600">{d.type}</Badge>
                      {d.is_primary && <Badge className="bg-teal-100 text-teal-800">principal</Badge>}
                      <Badge className={d.verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}>
                        {d.verified ? "Verificado" : "Pendiente"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleVerified(d.id, !d.verified)}
                    >
                      {d.verified ? "Desmarcar" : "Verificar"}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => remove(d.id)}>
                      Eliminar
                    </Button>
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
