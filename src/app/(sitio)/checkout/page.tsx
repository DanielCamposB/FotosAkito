import type { Metadata } from "next";
import { Checkout } from "@/components/carrito/Checkout";
import { Encabezado } from "@/components/tienda/Encabezado";
import { leerAjustes } from "@/lib/contenido/leer";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pagar", robots: { index: false } };

export default async function PaginaCheckout() {
  const supabase = await createClient();
  // La sesión se valida sin ir a Supabase, así el perfil se lee junto con lo demás.
  const user = (await supabase.auth.getClaims()).data?.claims;
  const [{ contacto }, zonas, perfil] = await Promise.all([
    leerAjustes(),
    supabase.from("shipping_zones").select("id, comuna, cost, is_test_price").eq("is_active", true).order("sort_order"),
    user ? supabase.from("profiles").select("full_name, phone").eq("id", user.sub).maybeSingle().then((r) => r.data) : null,
  ]);

  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
        <h1 className="titulo mb-8 text-4xl">Pagar</h1>
        <Checkout
          zonas={zonas.data ?? []}
          direccionRetiro={contacto?.direccion ?? "el local"}
          inicial={{ nombre: perfil?.full_name ?? "", email: user?.email ?? "", telefono: perfil?.phone ?? "" }}
        />
      </main>
    </>
  );
}
