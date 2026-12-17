"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cifrar, descifrar, huella, nuevaClave } from "@/lib/albumes/clave";
import { requireAdmin } from "@/lib/auth";
import { enviarCorreo } from "@/lib/correo/enviar";
import { correoClave } from "@/lib/correo/plantillas";
import { vendidos } from "@/lib/pedidos/estados";
import { urlSitio } from "@/lib/sitio";

const datosSchema = z.object({
  title: z.string().trim().min(1, "Escribe un título").max(120),
  client_name: z.string().trim().max(100),
  client_email: z.union([z.literal(""), z.string().trim().pipe(z.email())]),
  expires_at: z.union([z.literal("").transform(() => null), z.iso.date()]),
  booking_id: z.union([z.literal("").transform(() => null), z.guid()]),
  allow_download: z.boolean(),
  is_active: z.boolean(),
});

const leerDatos = (form: FormData) =>
  datosSchema.safeParse({
    ...Object.fromEntries(["title", "client_name", "client_email", "expires_at", "booking_id"].map((k) => [k, String(form.get(k) ?? "")])),
    allow_download: form.get("allow_download") === "on",
    is_active: form.get("is_active") === "on",
  });

const claveNueva = () => {
  const clave = nuevaClave();
  return { code_hash: huella(clave), code_encrypted: cifrar(clave) };
};

const ficha = (id: string, aviso: string) => `/admin/albumes/${id}?aviso=${aviso}`;
const leerId = (form: FormData, campo = "id") => z.guid().parse(form.get(campo));

export async function crearAlbum(form: FormData) {
  const { supabase } = await requireAdmin();
  const datos = leerDatos(form);
  if (!datos.success) redirect("/admin/albumes?aviso=datos");
  const { data, error } = await supabase.from("albums").insert({ ...datos.data, ...claveNueva() }).select("id").single();
  if (error) throw new Error("No se pudo crear el álbum.");
  redirect(ficha(data.id, "creado"));
}

export async function guardarAlbum(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = leerId(form);
  const datos = leerDatos(form);
  if (!datos.success) redirect(ficha(id, "datos"));
  const { error } = await supabase.from("albums").update(datos.data).eq("id", id);
  if (error) throw new Error("No se pudo guardar el álbum.");
  revalidatePath("/admin/albumes", "layout");
  redirect(ficha(id, "guardado"));
}

export async function cambiarClave(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = leerId(form);
  const { error } = await supabase.from("albums").update(claveNueva()).eq("id", id);
  if (error) throw new Error("No se pudo cambiar la clave.");
  redirect(ficha(id, "clave"));
}

export async function enviarClave(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = leerId(form);
  const { data } = await supabase.from("albums").select("title, code_encrypted, client_email").eq("id", id).single();
  if (!data?.client_email) redirect(ficha(id, "sin-correo"));
  const correo = correoClave(data.title, descifrar(data.code_encrypted), `${await urlSitio()}/fotos`);
  const enviado = await enviarCorreo(data.client_email, correo.asunto, correo.html);
  redirect(ficha(id, enviado ? "enviado" : "no-enviado"));
}

type Admin = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

async function compradas(supabase: Admin, fotoIds: string[]) {
  if (!fotoIds.length) return false;
  const { count, error } = await supabase
    .from("order_items")
    .select("id, orders!inner(status)", { count: "exact", head: true })
    .in("album_photo_id", fotoIds)
    .in("orders.status", vendidos);
  if (error) throw new Error("No se pudo revisar las ventas.");
  return Boolean(count);
}

type Archivos = { original_path: string; standard_path: string; preview_path: string };

async function borrarArchivos(supabase: Admin, fotos: Archivos[]) {
  if (!fotos.length) return;
  await Promise.all([
    supabase.storage.from("album-originales").remove(fotos.flatMap((f) => [f.original_path, f.standard_path])),
    supabase.storage.from("album-vistas").remove(fotos.map((f) => f.preview_path)),
  ]);
}

export async function borrarFoto(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = leerId(form);
  const albumId = leerId(form, "album");
  if (await compradas(supabase, [id])) redirect(ficha(albumId, "vendida"));
  const { data } = await supabase.from("album_photos").delete().eq("id", id).select("original_path, standard_path, preview_path");
  await borrarArchivos(supabase, data ?? []);
  revalidatePath(`/admin/albumes/${albumId}`);
}

export async function borrarAlbum(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = leerId(form);
  if (form.get("confirmar") !== "on") redirect(ficha(id, "confirmar"));
  const { data: fotos, error } = await supabase.from("album_photos").select("id, original_path, standard_path, preview_path").eq("album_id", id);
  if (error) throw new Error("No se pudo leer el álbum.");
  if (await compradas(supabase, fotos.map((f) => f.id))) redirect(ficha(id, "vendida"));
  const { error: fallo } = await supabase.from("albums").delete().eq("id", id);
  if (fallo) throw new Error("No se pudo borrar el álbum.");
  await borrarArchivos(supabase, fotos);
  redirect("/admin/albumes");
}
