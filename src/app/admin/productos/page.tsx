import Link from "next/link";
import { IconPlus, IconTags } from "@tabler/icons-react";
import { Lista } from "@/components/admin/Lista";
import { requireAdmin } from "@/lib/auth";

export default async function Productos() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name)")
    .is("deleted_at", null)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error("No se pudieron leer los productos.");

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Productos</h1>
      <div className="mb-8 flex flex-wrap items-center gap-6">
        <Link href="/admin/productos/nuevo" className="boton inline-flex items-center gap-2"><IconPlus size={18} /> Crear producto</Link>
        <Link href="/admin/productos/categorias" className="boton-borde inline-flex items-center gap-2"><IconTags size={18} /> Categorías</Link>
      </div>
      <Lista
        coleccion="productos"
        filas={data}
        editarHref={(id) => `/admin/productos/${id}`}
        detalle={(f) => (f.categories as { name: string }).name}
      />
    </>
  );
}
