import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";

/** Salta RLS. Solo en el servidor, para pedidos, pagos, cupones y subidas. */
export function createAdminClient() {
  const secreta = process.env.SUPABASE_SECRET_KEY;
  if (!secreta) throw new Error("Falta SUPABASE_SECRET_KEY (ver README).");
  return createClient(supabaseEnv().url, secreta, { auth: { persistSession: false } });
}
