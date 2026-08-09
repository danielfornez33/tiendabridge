"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea, Select, Switch, Label } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function NuevoProductoPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category_id: "",
    description: "",
    base_price_usd: "",
    compare_at_price_usd: "",
    stock: "0",
    sku: "",
    images: [] as string[],
    is_active: true,
    is_featured: false,
  });

  useEffect(() => {
    fetch("/api/dashboard/catalog/categories")
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : []));
  }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const uploadImage = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/dashboard/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
      toast("Imagen subida");
    } catch {
      toast("No se pudo subir la imagen", "error");
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    if (!imageUrl.trim()) return;
    setForm((f) => ({ ...f, images: [...f.images, imageUrl.trim()] }));
    setImageUrl("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/dashboard/catalog/products", {
      method: "POST",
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
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo crear el producto", "error");
      return;
    }
    toast("Producto creado");
    router.push("/panel/productos");
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Información básica</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre" hint="Ej: Paracetamol 500mg x20">
            <Input required value={form.name} onChange={(e) => set("name", e.target.value)} />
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
            <Input required type="number" step="0.01" min="0" value={form.base_price_usd} onChange={(e) => set("base_price_usd", e.target.value)} />
          </Field>
          <Field label="Precio de comparación (opcional)">
            <Input type="number" step="0.01" min="0" value={form.compare_at_price_usd} onChange={(e) => set("compare_at_price_usd", e.target.value)} />
          </Field>
          <Field label="Stock">
            <Input type="number" min="0" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          </Field>
          <Field label="SKU (opcional)">
            <Input value={form.sku} onChange={(e) => set("sku", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Imágenes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Pega una URL de imagen…"
            />
            <Button type="button" variant="outline" onClick={addImageUrl}>
              Agregar URL
            </Button>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Subir desde el dispositivo</label>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadImage(f);
              }}
              className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-teal-700 hover:file:bg-teal-100"
            />
          </div>
          {form.images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.images.map((url, i) => (
                <div key={i} className="relative">
                  <img src={url} alt="" className="h-20 w-20 rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, x) => x !== i) }))}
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
        <CardHeader>
          <CardTitle>Visibilidad</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="mb-0">Producto activo (visible en la tienda)</Label>
            <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="mb-0">Destacar en el inicio</Label>
            <Switch checked={form.is_featured} onCheckedChange={(v) => set("is_featured", v)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          Crear producto
        </Button>
      </div>
    </form>
  );
}
