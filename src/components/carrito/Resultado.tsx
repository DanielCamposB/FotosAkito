import Link from "next/link";
import { z } from "zod";
import { Encabezado } from "@/components/tienda/Encabezado";
import { leerPedido } from "@/lib/pedidos/servidor";

/** Pedido del enlace de retorno; solo lo conoce quien tiene el token. */
export async function pedidoDe(searchParams: Promise<{ pedido?: string }>) {
  const token = z.guid().safeParse((await searchParams).pedido);
  return token.success ? await leerPedido("public_token", token.data) : null;
}

export function Resultado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <>
      <Encabezado />
      <main className="mx-auto flex min-h-dvh max-w-6xl flex-col items-start gap-5 px-4 py-12 md:px-8">
        <h1 className="titulo text-4xl">{titulo}</h1>
        {children}
        <Link href="/tienda" className="text-sm underline">Volver a la tienda</Link>
      </main>
    </>
  );
}
