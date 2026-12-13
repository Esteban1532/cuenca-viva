import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Acepta la URL aunque venga con /rest/v1 o con barra final, como la muestra el panel de Supabase.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const supabaseConfigurado = Boolean(url && anonKey && !url.includes("TU-PROYECTO"));

let cliente: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!supabaseConfigurado) {
    throw new Error("Supabase no está configurado. Revisa el archivo .env.local.");
  }
  if (!cliente) {
    cliente = createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return cliente;
}
