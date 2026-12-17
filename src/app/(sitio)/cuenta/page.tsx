import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { salir } from "@/app/ingresar/actions";
import { Encabezado } from "@/components/tienda/Encabezado";
import { formatoCLP } from "@/lib/dinero";
import { fechaHora } from "@/lib/fechas";
import { estados, type Estado } from "@/lib/pedidos/estados";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

export default async function Cuenta() {
  const supabase = await createClient();
  const usuario = (await supabase.auth.getClaims()).data?.claims;
  if (!usuario) redirect("/ingresar");
  // El filtro por usuario es necesario: con sesión de administrador, RLS deja ver todos.
  const { data: pedidos, error } = await supabase
    .from("orders")
    .select("number, public_token, status, total, created_at")
    .eq("user_id", usuario.sub)
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudo leer el historial.");

  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
        <h1 className="titulo mb-2 text-4xl">Mi cuenta</h1>
        <p className="mb-8 text-plata">{usuario.email}</p>
        <h2 className="titulo mb-4 text-2xl">Mis pedidos</h2>
        {pedidos.length === 0 ? (
          <p className="text-plata">Todavía no tienes pedidos con esta cuenta.</p>
        ) : (
          <ul className="max-w-xl">
            {pedidos.map((p) => (
              <li key={p.public_token} className="border-t border-borde">
                <Link href={`/pedido/${p.public_token}`} className="flex flex-wrap justify-between gap-2 py-3 hover:underline">
                  <span className="font-semibold">#{p.number} · {estados[p.status as Estado]}</span>
                  <span className="font-mono text-sm">{formatoCLP(p.total)} · {fechaHora(p.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <form action={salir} className="mt-8">
          <button className="boton-borde boton-chico">Cerrar sesión</button>
        </form>
      </main>
    </>
  );
}
