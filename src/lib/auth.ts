import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Úsala en cada página y acción del panel. */
// cache(): el layout y la página comparten una sola verificación por solicitud.
// getClaims() valida la firma del token sin ir a Supabase; el rol sí se consulta en la base.
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/ingresar");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .single();
  if (profile?.role !== "admin") redirect("/ingresar?motivo=sin-permiso");

  return { supabase, user: { id: claims.sub, email: claims.email } };
});

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Para páginas del panel: las consultas parten junto con la verificación del rol en vez de esperarla.
 * Nada se muestra hasta confirmar que es administrador, y RLS protege las lecturas igual.
 */
export async function leerComoAdmin<T>(leer: (supabase: Supabase) => PromiseLike<T>) {
  const supabase = await createClient();
  const datos = Promise.resolve(leer(supabase));
  datos.catch(() => {}); // Si no es administrador, manda la redirección de requireAdmin.
  const admin = await requireAdmin();
  return { ...admin, datos: await datos };
}
