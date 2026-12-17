import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Entrar } from "@/components/album/Entrar";
import { Encabezado } from "@/components/tienda/Encabezado";
import { albumAbierto } from "@/lib/albumes/servidor";

export const metadata: Metadata = { title: "Mis fotos", robots: { index: false } };

export default async function Fotos() {
  if (await albumAbierto()) redirect("/fotos/album");
  return (
    <>
      <Encabezado />
      <main className="flex min-h-dvh flex-col items-center gap-6 bg-cuarto px-4 py-16 text-espuma">
        <h1 className="titulo text-center text-4xl">Mis fotos</h1>
        <p className="max-w-[45ch] text-center text-sm">Escribe la clave que te entregamos para ver tu álbum privado.</p>
        <Entrar />
      </main>
    </>
  );
}
