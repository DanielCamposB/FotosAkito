import type { Metadata } from "next";
import { Galeria } from "@/components/home/Galeria";
import { piezas } from "@/components/home/Secciones";
import { Encabezado } from "@/components/tienda/Encabezado";
import { leerTrabajos } from "@/lib/contenido/leer";

export const metadata: Metadata = {
  title: "Trabajos",
  description: "Trabajos de fotografía de Fotos Akito, en Algarrobo.",
  alternates: { canonical: "/trabajos" },
};

export default async function Trabajos() {
  const trabajos = await leerTrabajos();
  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
      <h1 className="titulo mb-10 text-4xl md:text-6xl">Trabajos</h1>
      {trabajos.length ? <Galeria piezas={piezas(trabajos)} /> : <p className="text-plata">Todavía no hay trabajos publicados.</p>}
      </main>
    </>
  );
}
