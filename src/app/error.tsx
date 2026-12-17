"use client";

import Link from "next/link";

export default function Fallo({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-6">
      <h1 className="titulo text-4xl">Algo falló</h1>
      <p className="text-plata">No pudimos cargar esta página. Intenta de nuevo en un momento.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="boton" onClick={() => retry()}>Reintentar</button>
        <Link href="/" className="underline">Ir al inicio</Link>
      </div>
    </main>
  );
}
