import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import type { Profile } from "@/lib/types";

export async function requireApiSuperAdmin(): Promise<Profile | NextResponse> {
  const profile = await getProfile();
  if (!profile) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (profile.role !== "super_admin") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }
  return profile;
}

export async function requireApiTenantAdmin(): Promise<Profile | NextResponse> {
  const profile = await getProfile();
  if (!profile) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (profile.role !== "tenant_admin" || !profile.tenant_id) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }
  return profile;
}

export function isErrorResponse<T>(r: T | NextResponse): r is NextResponse {
  return r instanceof NextResponse;
}
