import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-6">
      <h1 className="titulo text-4xl">No encontramos esa página</h1>
      <p className="text-plata">Puede que el enlace esté mal escrito o que ya no exista.</p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/" className="boton">Ir al inicio</Link>
        <Link href="/tienda" className="underline">Ver la tienda</Link>
      </div>
    </main>
  );
}
