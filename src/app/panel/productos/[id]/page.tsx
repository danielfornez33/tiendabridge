"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea, Select, Switch, Label } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function EditarProductoPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id as string;

  const [form, setForm] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/dashboard/catalog/products/${id}`).then((r) => r.json()),
      fetch("/api/dashboard/catalog/categories").then((r) => r.json()).catch(() => []),
    ]).then(([p, cats]) => {
      setForm({
        ...p,
        base_price_usd: String(p.base_price_usd ?? ""),
        compare_at_price_usd: p.compare_at_price_usd != null ? String(p.compare_at_price_usd) : "",
        stock: String(p.stock ?? 0),
        category_id: p.category_id ?? "",
      });
      setCategories(Array.isArray(cats) ? cats : []);
    });
  }, [id]);

  if (!form) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const uploadImage = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/dashboard/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setForm((f: any) => ({ ...f, images: [...(f.images ?? []), data.url] }));
    } else {
      toast(data.error || "Error al subir", "error");
    }
  };

  const addImageUrl = () => {
    if (!imageUrl.trim()) return;
    setForm((f: any) => ({ ...f, images: [...(f.images ?? []), imageUrl.trim()] }));
    setImageUrl("");
  };

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/dashboard/catalog/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        category_id: form.category_id || null,
        base_price_usd: Number(form.base_price_usd || 0),
        compare_at_price_usd: form.compare_at_price_usd ? Number(form.compare_at_price_usd) : null,
        stock: Number(form.stock || 0),
        sku: form.sku || null,
      }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Error al guardar", "error");
    } else {
      toast("Producto actualizado");
      router.push("/panel/productos");
    }
  };

  const remove = async () => {
    if (!confirm("¿Eliminar este producto?")) return;
    const res = await fetch(`/api/dashboard/catalog/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Producto eliminado");
      router.push("/panel/productos");
    } else {
      toast("No se pudo eliminar", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">{form.name}</h2>
        <div className="flex gap-2">
          <Button variant="danger" onClick={remove}>Eliminar</Button>
          <Button onClick={save} loading={saving}>Guardar</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Información básica</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre">
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Categoría">
            <Select value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
              <option value="">Sin categoría</option>
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Precio (USD)">
            <Input type="number" step="0.01" value={form.base_price_usd} onChange={(e) => set("base_price_usd", e.target.value)} />
          </Field>
          <Field label="Precio de comparación">
            <Input type="number" step="0.01" value={form.compare_at_price_usd} onChange={(e) => set("compare_at_price_usd", e.target.value)} />
          </Field>
          <Field label="Stock">
            <Input type="number" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </Field>
          <Field label="SKU">
            <Input value={form.sku ?? ""} onChange={(e) => set("sku", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <Textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Imágenes</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Pega una URL de imagen…" />
            <Button type="button" variant="outline" onClick={addImageUrl}>Agregar URL</Button>
          </div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadImage(f);
            }}
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-teal-700 hover:file:bg-teal-100"
          />
          {form.images?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.images.map((url: string, i: number) => (
                <div key={i} className="relative">
                  <img src={url} alt="" className="h-20 w-20 rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm((f: any) => ({ ...f, images: f.images.filter((_: string, x: number) => x !== i) }))}
                    className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Visibilidad</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="mb-0">Producto activo</Label>
            <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="mb-0">Destacado</Label>
            <Switch checked={form.is_featured} onCheckedChange={(v) => set("is_featured", v)} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
