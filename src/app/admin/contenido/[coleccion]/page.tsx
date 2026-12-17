import { notFound } from "next/navigation";
import { PaginaColeccion } from "@/components/admin/PaginaColeccion";
import { createClient } from "@/lib/supabase/server";
import { colecciones, esColeccion } from "@/lib/contenido/colecciones";

type Props = { params: Promise<{ coleccion: string }>; searchParams: Promise<{ editar?: string }> };

export default async function ColeccionPage({ params, searchParams }: Props) {
  const { coleccion } = await params;
  if (!esColeccion(coleccion) || colecciones[coleccion].grupo !== "contenido") notFound();

  // Sin await: PaginaColeccion la lee junto con la colección y verifica el rol.
  const opciones = coleccion === "ofrezco"
    ? createClient().then((supabase) => supabase.from("products").select("id, name").is("deleted_at", null).order("sort_order"))
      .then(({ data }) => ({ product_id: (data ?? []).map((p): [string, string] => [p.id, p.name]) }))
    : undefined;

  return (
    <PaginaColeccion
      coleccion={coleccion}
      ruta={`/admin/contenido/${coleccion}`}
      volver={{ href: "/admin/contenido", texto: "Volver a Contenido" }}
      editar={(await searchParams).editar}
      opciones={opciones}
    />
  );
}
