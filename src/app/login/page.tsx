"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Store } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Input, Field } from "@/components/ui";
import { useToast } from "@/components/toast";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      toast("Credenciales inválidas. Verifica e intenta de nuevo.", "error");
      return;
    }
    const next = searchParams.get("next") || "/panel";
    router.push(next);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <Field label="Correo electrónico">
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@farmacia.com"
          autoComplete="email"
        />
      </Field>
      <Field label="Contraseña">
        <Input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
        />
      </Field>
      <Button type="submit" loading={loading} className="w-full">
        Iniciar sesión
      </Button>
      <p className="text-center text-xs text-slate-400">
        ¿No tienes acceso? Las cuentas son creadas y aprobadas por el administrador.
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">TiendaBridge</h1>
          <p className="mt-1 text-sm text-slate-500">
            Acceso exclusivo para farmacias y administración.
          </p>
        </div>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-xs text-slate-400">
          <Link href="/" className="hover:text-slate-600">
            Plataforma TiendaBridge
          </Link>
        </p>
      </div>
    </div>
  );
}
