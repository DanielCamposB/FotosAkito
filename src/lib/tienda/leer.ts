import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { urlImagen } from "@/lib/imagen";
import type { Precio } from "./precios";

export type Variante = Precio & {
  id: string;
  name: string;
  photos_included: number | null;
  is_test_price: boolean;
  full_resolution: boolean;
};

export type Producto = {
  id: string;
  name: string;
  slug: string;
  description: string;
  allows_design: boolean;
  tallas: string[];
  colores: string[];
  categoria: { name: string; slug: string; kind: "digital" | "impresion" | "pack" | "evento"; sort_order: number };
  fotos: { id: string; src: string; alt: string }[];
  variantes: Variante[];
};

type Orden = { is_active: boolean; sort_order: number };
const visibles = <T extends Orden>(filas: T[]) => filas.filter((f) => f.is_active).sort((a, b) => a.sort_order - b.sort_order);

// Los filtros por is_active son necesarios: con sesión de administrador, RLS deja ver también lo oculto.
export const leerCatalogo = cache(async (): Promise<Producto[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories!inner(name, slug, kind, sort_order, is_active), product_images(*), product_variants(*)")
    .eq("is_active", true)
    .is("deleted_at", null)
    .eq("categories.is_active", true)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error("No se pudo leer la tienda.");

  return data
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      allows_design: p.allows_design,
      tallas: p.options.tallas ?? [],
      colores: p.options.colores ?? [],
      categoria: p.categories,
      fotos: visibles(p.product_images as (Orden & { id: string; image_path: string; alt: string })[]).map((f) => ({
        id: f.id,
        src: urlImagen(f.image_path),
        alt: f.alt,
      })),
      variantes: visibles(p.product_variants as (Orden & Variante)[]),
    }))
    .sort((a, b) => a.categoria.sort_order - b.categoria.sort_order);
});
