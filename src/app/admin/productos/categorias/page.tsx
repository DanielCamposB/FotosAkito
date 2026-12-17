import { PaginaColeccion } from "@/components/admin/PaginaColeccion";

export default async function Categorias({ searchParams }: { searchParams: Promise<{ editar?: string; aviso?: string }> }) {
  const { editar, aviso } = await searchParams;
  return (
    <PaginaColeccion
      coleccion="categorias"
      ruta="/admin/productos/categorias"
      volver={{ href: "/admin/productos", texto: "Volver a Productos" }}
      editar={editar}
      aviso={aviso === "en-uso" ? "Esa categoría tiene productos (o los tuvo), así que no se puede borrar. Ocúltala." : undefined}
    />
  );
}
