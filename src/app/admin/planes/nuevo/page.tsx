"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea, Switch, Label } from "@/components/ui";
import { useToast } from "@/components/toast";

const FEATURES = [
  { key: "ecommerce_mode", label: "Full E-commerce" },
  { key: "custom_domain", label: "Dominio propio" },
  { key: "rabbit_delivery", label: "Delivery Rabbit" },
  { key: "variants", label: "Variantes de producto" },
  { key: "upsells", label: "Up-sell / Cross-sell" },
];

export default function NuevoPlanPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    price_monthly_usd: "29.99",
    max_products: "500",
    max_categories: "100",
    templates: ["minimal", "corporate", "deals"] as string[],
    features: {
      ecommerce_mode: true,
      custom_domain: false,
      rabbit_delivery: false,
      variants: true,
      upsells: true,
    } as Record<string, boolean>,
  });

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const setFeature = (key: string, v: boolean) =>
    setForm((f) => ({ ...f, features: { ...f.features, [key]: v } }));

  const toggleTemplate = (id: string) => {
    const has = form.templates.includes(id);
    setForm((f) => ({
      ...f,
      templates: has ? f.templates.filter((t) => t !== id) : [...f.templates, id],
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-"),
        description: form.description,
        price_monthly_usd: Number(form.price_monthly_usd),
        sort: 0,
        features: {
          ...form.features,
          max_products: Number(form.max_products),
          max_categories: Number(form.max_categories),
          templates: form.templates,
        },
      }),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo crear el plan", "error");
      return;
    }
    toast("Plan creado");
    router.push("/admin/planes");
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos del plan</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre">
            <Input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Profesional" />
          </Field>
          <Field label="Slug">
            <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="profesional" />
          </Field>
          <Field label="Precio mensual (USD)">
            <Input
              required
              type="number"
              step="0.01"
              min="0"
              value={form.price_monthly_usd}
              onChange={(e) => set("price_monthly_usd", e.target.value)}
            />
          </Field>
          <div />
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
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
            <Input type="number" min="0" value={form.max_products} onChange={(e) => set("max_products", e.target.value)} />
          </Field>
          <Field label="Máximo de categorías">
            <Input type="number" min="0" value={form.max_categories} onChange={(e) => set("max_categories", e.target.value)} />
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
                <Switch checked={form.features[f.key]} onCheckedChange={(v) => setFeature(f.key, v)} />
              </div>
            ))}
          </div>
          <div>
            <Label>Plantillas disponibles</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["minimal", "corporate", "deals", "appmobile", "catalog"].map((id) => {
                const active = form.templates.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleTemplate(id)}
                    className={
                      active
                        ? "rounded-full bg-teal-700 px-3 py-1 text-sm font-medium text-white"
                        : "rounded-full border border-slate-300 px-3 py-1 text-sm text-slate-600 hover:bg-slate-50"
                    }
                  >
                    {id}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          Crear plan
        </Button>
      </div>
    </form>
  );
}
