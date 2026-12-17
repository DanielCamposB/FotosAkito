import { notFound } from "next/navigation";
import { PaginaColeccion } from "@/components/admin/PaginaColeccion";
import { requireAdmin } from "@/lib/auth";
import { colecciones, esColeccion } from "@/lib/contenido/colecciones";

type Props = { params: Promise<{ coleccion: string }>; searchParams: Promise<{ editar?: string }> };

export default async function ColeccionPage({ params, searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const { coleccion } = await params;
  if (!esColeccion(coleccion) || colecciones[coleccion].grupo !== "contenido") notFound();

  let opciones;
  if (coleccion === "ofrezco") {
    const { data } = await supabase.from("products").select("id, name").is("deleted_at", null).order("sort_order");
    opciones = { product_id: (data ?? []).map((p): [string, string] => [p.id, p.name]) };
  }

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
