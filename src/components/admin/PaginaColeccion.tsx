import Link from "next/link";
import { leerComoAdmin } from "@/lib/auth";
import { colecciones, type Coleccion, type ColeccionId } from "@/lib/contenido/colecciones";
import { ItemForm } from "./Formularios";
import { fotoDe, Lista } from "./Lista";

type Opciones = Record<string, [string, string][]>;

type Props = {
  coleccion: ColeccionId;
  ruta: string;
  volver: { href: string; texto: string };
  editar?: string;
  /** Puede llegar como promesa para leerla junto con la colección. */
  opciones?: Opciones | Promise<Opciones>;
  aviso?: string;
};

/** Listado completo de una colección sin registro padre, con alta y edición. */
export async function PaginaColeccion({ coleccion, ruta, volver, editar, opciones: pedidas, aviso }: Props) {
  const c: Coleccion = colecciones[coleccion];
  const { datos: [{ data, error }, opciones] } = await leerComoAdmin((supabase) => Promise.all([
    supabase.from(c.tabla).select("*").order("sort_order").order("created_at"),
    pedidas,
  ]));
  if (error) throw new Error("No se pudo leer el contenido.");
  const item = data.find((f) => f.id === editar);

  return (
    <>
      <Link href={item ? ruta : volver.href} className="text-sm underline">
        {item ? `Volver a ${c.titulo}` : volver.texto}
      </Link>
      <h1 className="titulo mt-4 mb-2 text-3xl">{item ? `Editar ${c.singular}` : c.titulo}</h1>
      {aviso && <p role="alert" className="mb-4 text-laboratorio">{aviso}</p>}
      {item ? (
        <div className="mt-6">
          <ItemForm key={item.id} coleccion={coleccion} item={item} foto={fotoDe(item)} opciones={opciones} />
        </div>
      ) : (
        <>
          <p className="mb-8 max-w-xl text-plata">{c.ayuda}</p>
          <Lista coleccion={coleccion} filas={data} editarHref={(id) => `${ruta}?editar=${id}`} />
          <h2 className="titulo mt-10 mb-4 text-2xl">Agregar {c.singular}</h2>
          <ItemForm coleccion={coleccion} opciones={opciones} />
        </>
      )}
    </>
  );
}
