import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Encabezado } from "@/components/tienda/Encabezado";
import { Foto } from "@/components/tienda/Foto";
import { Pedido } from "@/components/tienda/Pedido";
import { leerAjustes } from "@/lib/contenido/leer";
import { leerCatalogo } from "@/lib/tienda/leer";

type Props = { params: Promise<{ slug: string }> };

const buscar = async ({ params }: Props) => {
  const { slug } = await params;
  return (await leerCatalogo()).find((p) => p.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await buscar(props);
  return p ? { title: p.name, description: p.description || undefined, alternates: { canonical: `/tienda/${p.slug}` } } : {};
}

export default async function ProductoPage(props: Props) {
  const [p, { contacto }] = await Promise.all([buscar(props), leerAjustes()]);
  if (!p) notFound();
  const [principal, ...otras] = p.fotos;

  return (
    <>
      <Encabezado />
      <main className="mx-auto grid min-h-dvh max-w-6xl content-start gap-8 px-4 py-8 md:grid-cols-[7fr_5fr] md:px-8">
        <div className="flex flex-col gap-3">
          <Foto src={principal?.src} alt={principal?.alt} nombre={p.name} sizes="(max-width: 768px) 100vw, 650px" priority />
          {otras.length > 0 && (
            <ul className="grid grid-cols-3 gap-3">
              {otras.map((f) => (
                <li key={f.id} className="relative aspect-square">
                  <Image src={f.src} alt={f.alt} fill sizes="220px" className="object-cover" />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <Link href={`/tienda?categoria=${p.categoria.slug}`} className="text-sm underline">{p.categoria.name}</Link>
          <h1 className="titulo mt-2 mb-4 text-3xl md:text-4xl">{p.name}</h1>
          {p.description && <p className="mb-6 max-w-[55ch] whitespace-pre-line text-plata">{p.description}</p>}
          <Pedido key={p.id} producto={p} whatsapp={contacto?.whatsapp} />
        </div>
      </main>
    </>
  );
}
