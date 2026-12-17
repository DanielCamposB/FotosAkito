import type { Metadata } from "next";
import { Reserva } from "@/components/reservas/Reserva";
import { Encabezado } from "@/components/tienda/Encabezado";
import { sumarMeses } from "@/lib/calendario";
import { leerAjustes } from "@/lib/contenido/leer";
import { hoyChile } from "@/lib/fechas";
import { leerOcupados } from "@/lib/reservas";
import { leerCatalogo } from "@/lib/tienda/leer";

export const metadata: Metadata = { title: "Reservar", description: "Reserva fotógrafo para tu evento en el día que elijas.", alternates: { canonical: "/reservar" } };

export default async function Reservar({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const hoy = hoyChile();
  const hasta = `${sumarMeses(hoy.slice(0, 7), 18)}-28`;
  const [{ tipo }, catalogo, { contacto }, ocupados] = await Promise.all([searchParams, leerCatalogo(), leerAjustes(), leerOcupados(hoy, hasta)]);
  const tipos = catalogo.filter((p) => p.categoria.kind === "evento").flatMap((p) => p.variantes);

  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
        <h1 className="titulo mb-2 text-4xl">Reservar</h1>
        <p className="mb-8 max-w-[60ch] text-plata">Fotógrafo para tu evento, un día completo. Elige el tipo de evento y la fecha.</p>
        <Reserva tipos={tipos} inicial={tipo} hoy={hoy} hasta={hasta} ocupados={ocupados} whatsapp={contacto?.whatsapp} />
      </main>
    </>
  );
}
