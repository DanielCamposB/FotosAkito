import type { Metadata } from "next";
import Link from "next/link";
import { Encabezado } from "@/components/tienda/Encabezado";
import { Foto } from "@/components/tienda/Foto";
import { formatoCLP } from "@/lib/dinero";
import { leerCatalogo } from "@/lib/tienda/leer";
import { precioDesde } from "@/lib/tienda/precios";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Impresión de fotos, álbumes, llaveros grabados y recuerdos personalizados en Algarrobo.",
  alternates: { canonical: "/tienda" },
};

export default async function Tienda({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const catalogo = await leerCatalogo();
  const { categoria } = await searchParams;
  const categorias = [...new Map(catalogo.map((p) => [p.categoria.slug, p.categoria.name]))];
  const productos = catalogo.filter((p) => !categoria || p.categoria.slug === categoria);
  const filtro = (activo: boolean) =>
    `boton-borde boton-chico shrink-0 ${activo ? "border-mar bg-mar text-white" : ""}`;

  return (
    <>
      <Encabezado />
      <main className="mx-auto min-h-dvh max-w-6xl px-4 py-10 md:px-8">
        <h1 className="titulo mb-6 text-4xl md:text-6xl">Tienda</h1>
        {categorias.length > 1 && (
          <nav aria-label="Categorías" className="mb-10 flex flex-wrap gap-2">
            <Link href="/tienda" className={filtro(!categoria)}>Todo</Link>
            {categorias.map(([slug, nombre]) => (
              <Link key={slug} href={`/tienda?categoria=${slug}`} className={filtro(categoria === slug)}>{nombre}</Link>
            ))}
          </nav>
        )}
        {productos.length === 0 ? (
          <p className="text-plata">No hay productos publicados aquí.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-6">
            {productos.map((p, i) => {
              const desde = precioDesde(p.variantes);
              return (
                <li key={p.id} className="escalonar" style={{ "--i": i } as React.CSSProperties}>
                  <Link href={`/tienda/${p.slug}`} className="tarjeta group flex h-full flex-col p-2.5 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl">
                    <Foto src={p.fotos[0]?.src} alt={p.fotos[0]?.alt} nombre={p.name} sizes="(max-width: 768px) 50vw, 33vw" />
                    <h2 className="mt-3 px-1.5 font-semibold">{p.name}</h2>
                    <p className="mb-3 px-1.5 font-mono text-xs text-plata">
                      {desde === null ? "A conversar" : `Desde ${formatoCLP(desde)}`}
                      {p.variantes.some((v) => v.is_test_price) && " · de prueba"}
                    </p>
                    <span className="boton boton-chico mt-auto self-start">{desde === null ? "Consultar" : "Ver precios"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
