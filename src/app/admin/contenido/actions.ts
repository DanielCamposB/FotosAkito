"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { mover, ordenarSecciones, portadaSchema, sobreMiSchema } from "@/lib/contenido/ajustes";
import { colecciones, esColeccion, type Coleccion } from "@/lib/contenido/colecciones";

export type Estado = { ok?: number; error?: string; errores?: Record<string, string> };
type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

const fallo: Estado = { error: "No se pudo guardar. Inténtalo de nuevo." };
const publicar = () => revalidatePath("/", "layout");
const erroresDe = (error: z.ZodError) => Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));

function coleccionDe(form: FormData): Coleccion {
  const id = String(form.get("coleccion"));
  if (!esColeccion(id)) throw new Error("Colección desconocida.");
  return colecciones[id];
}
const idDe = (form: FormData) => z.guid().parse(form.get("id"));
const padreDe = (c: Coleccion, form: FormData) => (c.padre ? ([c.padre, z.guid().parse(form.get("padre"))] as const) : null);

async function slugLibre(supabase: Supabase, tabla: string, nombre: string) {
  const base =
    nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  const { data } = await supabase.from(tabla).select("slug").like("slug", `${base}%`);
  const usados = new Set(data?.map((f) => f.slug));
  let slug = base;
  for (let n = 2; usados.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Posición siguiente dentro de la colección (o del producto que la contiene). */
function ordenados(supabase: Supabase, c: Coleccion, form: FormData) {
  let consulta = supabase.from(c.tabla).select("id, sort_order");
  const padre = padreDe(c, form);
  if (padre) consulta = consulta.eq(...padre);
  if (c.borradoSuave) consulta = consulta.is("deleted_at", null);
  return consulta.order("sort_order").order("created_at");
}

/** Devuelve la ruta subida, null si no se eligió foto, o lanza si el archivo no sirve. */
async function subirFoto(supabase: Supabase, carpeta: string, form: FormData) {
  const foto = form.get("imagen");
  if (!(foto instanceof File) || foto.size === 0) return null;
  if (!["image/webp", "image/jpeg"].includes(foto.type) || foto.size > 3 * 1024 * 1024) {
    throw new Error("La foto debe pesar menos de 3 MB.");
  }
  const ruta = `${carpeta}/${crypto.randomUUID()}.${foto.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await supabase.storage.from("publico").upload(ruta, foto, { contentType: foto.type, cacheControl: "31536000" });
  if (error) throw new Error("No se pudo subir la foto. Inténtalo de nuevo.");
  return ruta;
}

async function borrarFoto(supabase: Supabase, ruta: unknown) {
  if (typeof ruta === "string" && ruta && !ruta.startsWith("http")) await supabase.storage.from("publico").remove([ruta]);
}

export async function guardarItem(_prev: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await requireAdmin();
  const c = coleccionDe(form);
  const id = form.get("id") ? idDe(form) : null;
  const parsed = c.schema.safeParse(Object.fromEntries(c.campos.map((f) => [f.name, String(form.get(f.name) ?? "")])));
  if (!parsed.success) return { errores: erroresDe(parsed.error) };

  let ruta: string | null = null;
  try {
    if (c.recorte) ruta = await subirFoto(supabase, c.tabla, form);
  } catch (e) {
    return { errores: { imagen: (e as Error).message } };
  }
  if (c.recorte && !c.fotoOpcional && !id && !ruta) return { errores: { imagen: "Elige una foto" } };
  const valores = { ...parsed.data, ...(ruta && { image_path: ruta }) };

  if (id) {
    const anterior = c.recorte && ruta ? (await supabase.from(c.tabla).select("image_path").eq("id", id).single()).data : null;
    const { error } = await supabase.from(c.tabla).update(valores).eq("id", id);
    if (error) return fallo;
    await borrarFoto(supabase, anterior?.image_path);
  } else {
    const { data: filas } = await ordenados(supabase, c, form);
    const padre = padreDe(c, form);
    const nombre = (valores as { name?: unknown }).name;
    const { data: creado, error } = await supabase
      .from(c.tabla)
      .insert({
        ...valores,
        ...(padre && { [padre[0]]: padre[1] }),
        ...(c.conSlug && { slug: await slugLibre(supabase, c.tabla, String(nombre)) }),
        sort_order: (filas?.at(-1)?.sort_order ?? 0) + 1,
      })
      .select("id")
      .single();
    if (error) {
      await borrarFoto(supabase, ruta);
      return fallo;
    }
    // Un producto nuevo sigue en su ficha para agregar fotos y precios.
    if (c.tabla === "products") {
      publicar();
      redirect(`/admin/productos/${creado.id}`);
    }
  }
  publicar();
  return { ok: Date.now() };
}

export async function moverItem(form: FormData) {
  const { supabase } = await requireAdmin();
  const c = coleccionDe(form);
  const id = idDe(form);
  const paso = form.get("paso") === "-1" ? -1 : 1;
  const { data, error } = await ordenados(supabase, c, form);
  if (error) throw new Error("No se pudo ordenar.");
  const nuevo = mover(data, data.findIndex((f) => f.id === id), paso);
  await Promise.all(
    nuevo.flatMap((fila, i) => (fila.sort_order !== i + 1 ? [supabase.from(c.tabla).update({ sort_order: i + 1 }).eq("id", fila.id)] : [])),
  );
  publicar();
}

export async function alternarItem(form: FormData) {
  const { supabase } = await requireAdmin();
  const c = coleccionDe(form);
  const { error } = await supabase.from(c.tabla).update({ is_active: form.get("activar") === "true" }).eq("id", idDe(form));
  if (error) throw new Error("No se pudo cambiar el estado.");
  publicar();
}

export async function borrarItem(form: FormData) {
  const { supabase } = await requireAdmin();
  const c = coleccionDe(form);
  if (c.borradoSuave) {
    const { error } = await supabase.from(c.tabla).update({ deleted_at: new Date().toISOString(), is_active: false }).eq("id", idDe(form));
    if (error) throw new Error("No se pudo borrar.");
  } else {
    const { data, error } = await supabase.from(c.tabla).delete().eq("id", idDe(form)).select("*").single();
    // Una categoría con productos (incluso borrados) no se puede eliminar.
    if (error?.code === "23503") redirect("/admin/productos/categorias?aviso=en-uso");
    if (error) throw new Error("No se pudo borrar.");
    await borrarFoto(supabase, data.image_path);
  }
  publicar();
}

async function guardarAjuste(supabase: Supabase, key: string, value: unknown): Promise<Estado> {
  const { error } = await supabase.from("site_settings").upsert({ key, value, is_public: true });
  if (error) return fallo;
  publicar();
  return { ok: Date.now() };
}

export async function cambiarSecciones(form: FormData) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("site_settings").select("value").eq("key", "secciones").maybeSingle();
  let secciones = ordenarSecciones(data?.value);
  const indice = secciones.findIndex((s) => s.id === form.get("id"));
  if (indice < 0) return;
  const accion = form.get("accion");
  if (accion === "alternar") secciones[indice] = { ...secciones[indice], activa: !secciones[indice].activa };
  else secciones = mover(secciones, indice, accion === "subir" ? -1 : 1);
  const r = await guardarAjuste(supabase, "secciones", secciones);
  if (r.error) throw new Error(r.error);
}

export async function guardarPortada(_prev: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await requireAdmin();
  const parsed = portadaSchema.safeParse({ titulo: form.get("titulo"), nombre: form.get("nombre") });
  if (!parsed.success) return { errores: erroresDe(parsed.error) };
  // El navegador envía los saltos de línea como \r\n.
  return guardarAjuste(supabase, "portada", { ...parsed.data, titulo: parsed.data.titulo.replace(/\r/g, "") });
}

export async function guardarSobreMi(_prev: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await requireAdmin();
  const parsed = sobreMiSchema.safeParse({ titulo: form.get("titulo"), texto: form.get("texto"), alt: form.get("alt") });
  if (!parsed.success) return { errores: erroresDe(parsed.error) };
  const { data } = await supabase.from("site_settings").select("value").eq("key", "sobre_mi").maybeSingle();
  const anterior: string = data?.value?.image_path ?? "";
  let nueva: string | null = null;
  try {
    nueva = await subirFoto(supabase, "sobre_mi", form);
  } catch (e) {
    return { errores: { imagen: (e as Error).message } };
  }
  const image_path = nueva ?? (form.get("quitar_foto") === "on" ? "" : anterior);
  const r = await guardarAjuste(supabase, "sobre_mi", { ...parsed.data, image_path });
  if (!r.error && image_path !== anterior) await borrarFoto(supabase, anterior);
  return r;
}
