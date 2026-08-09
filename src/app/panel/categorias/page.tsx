"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Switch } from "@/components/ui";

export default function CategoriasPage() {
  const { toast } = useToast();
  const [cats, setCats] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch("/api/dashboard/catalog/categories");
    const data = await res.json();
    setCats(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const res = await fetch("/api/dashboard/catalog/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo crear", "error");
      return;
    }
    toast("Categoría creada");
    setName("");
    load();
  };

  const toggleActive = async (id: string, is_active: boolean) => {
    const res = await fetch(`/api/dashboard/catalog/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active }),
    });
    if (res.ok) {
      load();
    }
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar categoría?")) return;
    const res = await fetch(`/api/dashboard/catalog/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Categoría eliminada");
      load();
    } else {
      toast("No se pudo eliminar (puede tener productos)", "error");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader><CardTitle>Nueva categoría</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={add} className="space-y-3">
            <Field label="Nombre">
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Analgésicos" />
            </Field>
            <Button type="submit" loading={saving} className="w-full">
              Crear
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Categorías ({cats.length})</CardTitle></CardHeader>
        <CardContent>
          {cats.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Sin categorías.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {cats.map((c: any) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-400">/{c.slug}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">{c.is_active ? "activa" : "oculta"}</span>
                      <Switch checked={c.is_active} onCheckedChange={(v) => toggleActive(c.id, v)} />
                    </div>
                    <Button size="sm" variant="danger" onClick={() => remove(c.id)}>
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
