import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pedidoDe, Resultado } from "@/components/carrito/Resultado";
import { VaciarCarrito } from "@/components/carrito/Sueltos";
import { formatoCLP } from "@/lib/dinero";

export const metadata: Metadata = { title: "Pago recibido", robots: { index: false }, referrer: "no-referrer" };

export default async function Exito({ searchParams }: { searchParams: Promise<{ pedido?: string }> }) {
  const pedido = await pedidoDe(searchParams);
  if (!pedido || pedido.status === "pendiente_pago" || pedido.status === "cancelado") notFound();
  return (
    <Resultado titulo="¡Pago recibido!">
      <VaciarCarrito />
      <p>Tu pedido <strong>#{pedido.number}</strong> por {formatoCLP(pedido.total)} está pagado.</p>
      <Link href={`/pedido/${pedido.public_token}`} className="boton">Ver mi pedido</Link>
    </Resultado>
  );
}
