import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemForm } from "@/components/admin/Formularios";
import { fotoDe, Lista, type Fila } from "@/components/admin/Lista";
import { requireAdmin } from "@/lib/auth";
import { colecciones } from "@/lib/contenido/colecciones";
import { describirPrecio, type Precio } from "@/lib/tienda/precios";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ editar?: string }> };

export default async function Producto({ params, searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { editar } = await searchParams;
  const [producto, categorias, fotos, variantes] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).is("deleted_at", null).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("product_images").select("*").eq("product_id", id).order("sort_order").order("created_at"),
    supabase.from("product_variants").select("*").eq("product_id", id).order("sort_order").order("created_at"),
  ]);
  if (!producto.data) notFound();
  if (fotos.error || variantes.error) throw new Error("No se pudo leer el producto.");

  const p = producto.data;
  const ruta = `/admin/productos/${id}`;
  const hijas = [
    ["fotos", fotos.data],
    ["variantes", variantes.data],
  ] as const;

  // Edición de una foto o un precio: solo ese formulario.
  for (const [coleccion, filas] of hijas) {
    const item = filas.find((f) => f.id === editar);
    if (!item) continue;
    return (
      <>
        <Link href={ruta} className="text-sm underline">Volver a {p.name}</Link>
        <h1 className="titulo mt-4 mb-6 text-3xl">Editar {colecciones[coleccion].singular}</h1>
        <ItemForm key={item.id} coleccion={coleccion} item={item} foto={fotoDe(item)} padre={id} />
      </>
    );
  }

  const datos = { ...p, tallas: (p.options.tallas ?? []).join(", "), colores: (p.options.colores ?? []).join(", ") };
  return (
    <>
      <div className="flex flex-wrap gap-6 text-sm">
        <Link href="/admin/productos" className="underline">Volver a Productos</Link>
        {p.is_active && <Link href={`/tienda/${p.slug}`} className="underline">Ver en la tienda</Link>}
      </div>
      <h1 className="titulo mt-4 mb-6 text-3xl">{p.name}</h1>
      <ItemForm
        coleccion="productos"
        item={datos}
        opciones={{ category_id: (categorias.data ?? []).map((c): [string, string] => [c.id, c.name]) }}
      />
      {hijas.map(([coleccion, filas]) => (
        <section key={coleccion} className="mt-12">
          <h2 className="titulo mb-2 text-2xl">{colecciones[coleccion].titulo}</h2>
          <p className="mb-4 max-w-xl text-plata">{colecciones[coleccion].ayuda}</p>
          <Lista
            coleccion={coleccion}
            filas={filas as Fila[]}
            padre={id}
            editarHref={(f) => `${ruta}?editar=${f}`}
            detalle={
              coleccion === "variantes"
                ? (f) => `${describirPrecio(f as unknown as Precio)}${f.is_test_price ? " · de prueba" : ""}`
                : undefined
            }
          />
          <h3 className="titulo mt-6 mb-4 text-lg">Agregar {colecciones[coleccion].singular}</h3>
          <ItemForm coleccion={coleccion} padre={id} />
        </section>
      ))}
    </>
  );
}
