import Link from "next/link";
import { ItemForm } from "@/components/admin/Formularios";
import { requireAdmin } from "@/lib/auth";

export default async function NuevoProducto() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("categories").select("id, name").order("sort_order");
  return (
    <>
      <Link href="/admin/productos" className="text-sm underline">Volver a Productos</Link>
      <h1 className="titulo mt-4 mb-2 text-3xl">Crear producto</h1>
      <p className="mb-6 text-plata">Después de guardarlo podrás agregar sus fotos y precios.</p>
      <ItemForm coleccion="productos" opciones={{ category_id: (data ?? []).map((c): [string, string] => [c.id, c.name]) }} />
    </>
  );
}
