"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Switch, Label, Badge } from "@/components/ui";

export default function RabbitPage() {
  const { toast } = useToast();
  const [cfg, setCfg] = useState<any>(null);
  const [apiKey, setApiKey] = useState("");
  const [creditCenter, setCreditCenter] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await fetch("/api/dashboard/rabbit");
    const data = await res.json();
    setCfg(data);
    setCreditCenter(!!data.rabbit_credit_center);
  };

  useEffect(() => {
    load();
  }, []);

  if (!cfg) return <p className="py-10 text-center text-sm text-slate-500">Cargando…</p>;

  const save = async () => {
    if (!apiKey.trim()) {
      toast("Ingresa la API Key de Rabbit", "error");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/dashboard/rabbit", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rabbit_api_key: apiKey.trim(), rabbit_credit_center: creditCenter }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "No se pudo configurar", "error");
      return;
    }
    toast("Rabbit Delivery configurado");
    setApiKey("");
    load();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Conexión</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="mb-0">Estado</Label>
            <Badge className={cfg.rabbit_enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}>
              {cfg.rabbit_enabled ? "Conectado" : "Sin conectar"}
            </Badge>
          </div>
          <Field label="API Key de Rabbit">
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={cfg.rabbit_enabled ? "•••••••• (dejar vacío para mantener)" : "sk_rabbit_…"}
            />
          </Field>
          <div className="flex items-center justify-between">
            <div>
              <Label className="mb-0">Centro de crédito</Label>
              <p className="text-xs text-slate-500">Pagar envíos a crédito (cuenta Rabbit).</p>
            </div>
            <Switch checked={creditCenter} onCheckedChange={setCreditCenter} />
          </div>
          <Button onClick={save} loading={saving} className="w-full">
            Guardar configuración
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Cómo funciona</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            1. Obtén tu API Key en tu cuenta de{" "}
            <a href="https://rabbit.cool" target="_blank" rel="noreferrer" className="font-medium text-teal-700">
              Rabbit Delivery
            </a>
            .
          </p>
          <p>
            2. Pega la API Key y guarda. TiendaBridge registra el webhook de estado automáticamente.
          </p>
          <p>
            3. Cuando un pedido con delivery pase a <strong>pagado</strong>, se crea el envío en Rabbit y el
            cliente recibe el link de seguimiento.
          </p>
          <p>
            4. Los cambios de estado del delivery (asignado, en camino, entregado) se reflejan automáticamente.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
