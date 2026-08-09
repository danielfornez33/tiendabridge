"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea, Switch, Label, Badge } from "@/components/ui";
import { useToast } from "@/components/toast";

const FEATURES = [
  { key: "ecommerce_mode", label: "Full E-commerce" },
  { key: "custom_domain", label: "Dominio propio" },
  { key: "rabbit_delivery", label: "Delivery Rabbit" },
  { key: "variants", label: "Variantes de producto" },
  { key: "upsells", label: "Up-sell / Cross-sell" },
];

export default function EditarPlanPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id as string;

  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/plans/${id}`)
      .then((r) => r.json())
      .then((p) =>
        setForm({
          ...p,
          max_products: String(p.features?.max_products ?? 100),
          max_categories: String(p.features?.max_categories ?? 30),
          templates: p.features?.templates ?? ["minimal"],
        }),
      )
      .catch(() => {});
  }, [id]);

  if (!form) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const setFeature = (key: string, v: boolean) =>
    setForm((f: any) => ({ ...f, features: { ...f.features, [key]: v } }));

  const toggleTemplate = (t: string) => {
    const has = form.templates.includes(t);
    setForm((f: any) => ({
      ...f,
      templates: has ? f.templates.filter((x: string) => x !== t) : [...f.templates, t],
    }));
  };

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/admin/plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        slug: form.slug,
        description: form.description,
        price_monthly_usd: Number(form.price_monthly_usd),
        is_active: form.is_active,
        features: {
          ...form.features,
          max_products: Number(form.max_products),
          max_categories: Number(form.max_categories),
          templates: form.templates,
        },
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Error al guardar", "error");
    } else {
      toast("Plan actualizado");
      router.push("/admin/planes");
    }
  };

  const remove = async () => {
    if (!confirm("¿Eliminar este plan?")) return;
    const res = await fetch(`/api/admin/plans/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Plan eliminado");
      router.push("/admin/planes");
    } else {
      toast("No se pudo eliminar", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-slate-900">{form.name}</h2>
          <Badge className={form.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}>
            {form.is_active ? "Activo" : "Inactivo"}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" onClick={remove}>
            Eliminar
          </Button>
          <Button onClick={save} loading={saving}>
            Guardar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del plan</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre">
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Slug">
            <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} />
          </Field>
          <Field label="Precio mensual (USD)">
            <Input
              type="number"
              step="0.01"
              value={form.price_monthly_usd}
              onChange={(e) => set("price_monthly_usd", e.target.value)}
            />
          </Field>
          <div className="flex items-center gap-2 pt-6">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <label className="text-sm text-slate-700">Plan activo</label>
          </div>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Límites</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Máximo de productos">
            <Input type="number" value={form.max_products} onChange={(e) => set("max_products", e.target.value)} />
          </Field>
          <Field label="Máximo de categorías">
            <Input type="number" value={form.max_categories} onChange={(e) => set("max_categories", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Características</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {FEATURES.map((f) => (
              <div key={f.key} className="flex items-center justify-between">
                <Label className="mb-0">{f.label}</Label>
                <Switch checked={!!form.features?.[f.key]} onCheckedChange={(v) => setFeature(f.key, v)} />
              </div>
            ))}
          </div>
          <div>
            <Label>Plantillas</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["minimal", "corporate", "deals", "appmobile", "catalog"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTemplate(t)}
                  className={
                    form.templates?.includes(t)
                      ? "rounded-full bg-teal-700 px-3 py-1 text-sm font-medium text-white"
                      : "rounded-full border border-slate-300 px-3 py-1 text-sm text-slate-600 hover:bg-slate-50"
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
