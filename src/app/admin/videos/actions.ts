"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { almacen } from "@/lib/video/almacen";
import { insertable } from "@/lib/video/enlaces";

const datosSchema = z.object({
  title: z.string().trim().min(1, "Escribe un título.").max(120),
  description: z.string().trim().max(500),
  source: z.enum(["archivo", "enlace"]),
  url: z.string().trim().max(300),
  // Ruta del archivo recién subido; vacía si no se cambió.
  path: z.union([z.literal(""), z.string().regex(/^[0-9a-f-]{36}\.(mp4|webm)$/)]),
  is_active: z.boolean(),
});

// Sin 0/o ni 1/i/l, por si alguien escribe la dirección a mano.
const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789";
const nuevoSlug = () => Array.from({ length: 6 }, () => LETRAS[randomInt(LETRAS.length)]).join("");

export async function guardarVideo(form: FormData): Promise<{ id: string } | { error: string }> {
  const { supabase } = await requireAdmin();
  const leido = datosSchema.safeParse({
    ...Object.fromEntries(["title", "description", "source", "url", "path"].map((k) => [k, String(form.get(k) ?? "")])),
    is_active: form.get("is_active") === "on",
  });
  if (!leido.success) return { error: leido.error.issues[0]?.message ?? "Revisa los datos." };
  const { path, url, ...datos } = leido.data;
  const id = form.get("id") ? z.guid().parse(form.get("id")) : null;

  let anterior: string | null = null;
  if (id) {
    const { data, error } = await supabase.from("videos").select("path").eq("id", id).single();
    if (error) return { error: "No se encontró el video." };
    anterior = data.path;
  }

  const videos = almacen(supabase);
  let origen: { path: string | null; url: string | null };
  if (datos.source === "enlace") {
    if (!insertable(url)) return { error: "Pega un enlace de YouTube o Vimeo." };
    origen = { path: null, url };
  } else {
    if (path && !(await videos.existe(path))) return { error: "El archivo no llegó. Súbelo otra vez." };
    const ruta = path || anterior;
    if (!ruta) return { error: "Elige el archivo de video." };
    origen = { path: ruta, url: null };
  }

  if (id) {
    const { error } = await supabase.from("videos").update({ ...datos, ...origen }).eq("id", id);
    if (error) return { error: "No se pudo guardar el video." };
    if (anterior && anterior !== origen.path) await videos.borrar(anterior);
    revalidatePath("/admin/videos", "layout");
    return { id };
  }

  for (let intento = 0; intento < 3; intento++) {
    const { data, error } = await supabase.from("videos").insert({ ...datos, ...origen, slug: nuevoSlug() }).select("id").single();
    if (!error) return { id: data.id };
    if (error.code !== "23505") break; // 23505: la dirección ya existía; se prueba otra
  }
  return { error: "No se pudo crear el video." };
}

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const qrSchema = z.object({
  oscuro: color,
  claro: color,
  logo: z.string().max(300_000).regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/).optional(),
});

export async function guardarQr(id: string, opciones: unknown) {
  const { supabase } = await requireAdmin();
  const datos = qrSchema.safeParse(opciones);
  if (!datos.success) return false;
  const { error } = await supabase.from("videos").update({ qr_options: datos.data }).eq("id", z.guid().parse(id));
  if (!error) revalidatePath(`/admin/videos/${id}`);
  return !error;
}

export async function borrarVideo(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.guid().parse(form.get("id"));
  if (form.get("confirmar") !== "on") redirect(`/admin/videos/${id}?aviso=confirmar`);
  const { data, error } = await supabase.from("videos").delete().eq("id", id).select("path").single();
  if (error) throw new Error("No se pudo borrar el video.");
  if (data.path) await almacen(supabase).borrar(data.path);
  redirect("/admin/videos");
}
