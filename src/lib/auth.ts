import { redirect } from "next/navigation";
import { createServerClientScoped } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";

export async function getSession() {
  const supabase = await createServerClientScoped();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

export async function getProfile(): Promise<Profile | null> {
  const session = await getSession();
  if (!session?.user) return null;
  const { data } = await createAdminClient()
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function requireProfile(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  return profile;
}

export async function requireSuperAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "super_admin") redirect("/login");
  return profile;
}

export async function requireTenantAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "tenant_admin" || !profile.tenant_id) redirect("/login");
  return profile;
}
