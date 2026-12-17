import Image from "next/image";
import Link from "next/link";
import { CarritoBoton } from "@/components/carrito/Carrito";
import { EnlaceMenu } from "@/components/EnlaceMenu";
import { BotonTema } from "@/components/Tema";

/** Encabezado claro de las páginas interiores. */
export function Encabezado() {
  return (
    <header className="sticky top-0 z-20 border-b border-borde bg-fibra/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link href="/" className="shrink-0">
          <Image src="/logo.jpg" alt="Fotos Akito, ir al inicio" width={472} height={413} className="h-9 w-20 object-cover md:h-12 md:w-28 mix-blend-multiply brightness-105 contrast-125 dark:mix-blend-screen dark:invert" />
        </Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center justify-end gap-0.5 sm:gap-2">
          <EnlaceMenu href="/" texto="Inicio" className="max-sm:hidden" />
          <EnlaceMenu href="/trabajos" texto="Trabajos" />
          <EnlaceMenu href="/tienda" texto="Tienda" />
          <EnlaceMenu href="/reservar" texto="Reservar" />
          <EnlaceMenu href="/fotos" texto="Mis fotos" />
          <CarritoBoton />
          <BotonTema />
        </nav>
      </div>
    </header>
  );
}
