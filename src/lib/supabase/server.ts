import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

let client: SupabaseClient | null = null;

export async function createServerClientScoped(): Promise<SupabaseClient> {
  if (client) return client;
  const cookieStore = await cookies();

  client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component; safe to ignore when
            // proxy is refreshing sessions.
          }
        },
      },
    },
  ) as unknown as SupabaseClient;
  return client;
}
