import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Días bloqueados o ya reservados (sin datos de quién). */
export async function leerOcupados(desde: string, hasta: string): Promise<string[]> {
  const { data, error } = await createAdminClient().rpc("dias_ocupados", { p_desde: desde, p_hasta: hasta });
  if (error) throw new Error("No se pudo leer la disponibilidad.");
  return data;
}
