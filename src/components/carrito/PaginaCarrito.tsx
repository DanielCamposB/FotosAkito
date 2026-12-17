"use client";

import Link from "next/link";
import { useCotizacion } from "@/lib/carrito/useCotizacion";
import { Items } from "./Items";
import { Totales } from "./Totales";

export function PaginaCarrito() {
  const { lineas, cotizacion, fallo } = useCotizacion();
  if (lineas.length === 0) {
    return (
      <>
        <p className="mb-6 text-plata">Tu carrito está vacío.</p>
        <Link href="/tienda" className="boton">Ir a la tienda</Link>
      </>
    );
  }
  if (!cotizacion) return <p role="status" className="text-plata">{fallo ? "No pudimos calcular el carrito. Recarga la página." : "Calculando…"}</p>;
  const conErrores = cotizacion.items.some((i) => i.error);
  return (
    <div className="grid gap-8 md:grid-cols-[7fr_5fr]">
      <Items items={cotizacion.items} editable />
      <div className="flex flex-col gap-4 md:sticky md:top-4 md:self-start">
        <Totales {...cotizacion} />
        <p className="text-sm text-plata">El envío y los cupones se ven al pagar.</p>
        {conErrores ? (
          <p role="alert" className="text-sm text-laboratorio">Revisa los productos marcados antes de pagar.</p>
        ) : (
          <Link href="/checkout" className="boton text-center">Ir a pagar</Link>
        )}
      </div>
    </div>
  );
}
