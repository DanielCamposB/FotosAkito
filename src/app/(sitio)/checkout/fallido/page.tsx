import type { Metadata } from "next";
import Link from "next/link";
import { pedidoDe, Resultado } from "@/components/carrito/Resultado";
import { PagarAhora } from "@/components/carrito/Sueltos";

export const metadata: Metadata = { title: "Pago no realizado", robots: { index: false }, referrer: "no-referrer" };

export default async function Fallido({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  const pedido = await pedidoDe(searchParams);
  return (
    <Resultado titulo="El pago no se realizó">
      <p>No se hizo ningún cobro por este intento. Tu carrito sigue guardado.</p>
      {pedido?.status === "pendiente_pago" ? <PagarAhora token={pedido.public_token} /> : <Link href="/checkout" className="boton">Volver a intentar</Link>}
    </Resultado>
  );
}
