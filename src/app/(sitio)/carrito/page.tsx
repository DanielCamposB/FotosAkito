import type { Metadata } from "next";
import { PaginaCarrito } from "@/components/carrito/PaginaCarrito";
import { Encabezado } from "@/components/tienda/Encabezado";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function Carrito() {
  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
        <h1 className="titulo mb-8 text-4xl">Carrito</h1>
        <PaginaCarrito />
      </main>
    </>
  );
}
