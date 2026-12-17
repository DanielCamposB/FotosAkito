import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Contacto } from "@/lib/contacto";
import { ordenarSecciones, type Portada, type SobreMi } from "./ajustes";

export type Foto = { id: string; image_path: string; alt: string };
export type Trabajo = { id: string; image_path: string; title: string; category: string; is_featured: boolean };
export type Evento = { id: string; image_path: string; title: string; event_date: string; description: string };
export type Servicio = { id: string; image_path: string | null; title: string; description: string; product_id: string | null };
export type Red = { id: string; network: string; url: string };

// El filtro por is_active es necesario: con sesión de administrador, RLS deja ver también lo oculto.
async function activos<T>(tabla: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(tabla)
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`No se pudo leer ${tabla}.`);
  return data as T[];
}

export const leerAjustes = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_settings").select("key, value").eq("is_public", true);
  if (error) throw new Error("No se pudo leer la configuración.");
  const ajustes = Object.fromEntries(data.map((f) => [f.key, f.value]));
  return {
    contacto: ajustes.contacto as Contacto | undefined,
    portada: ajustes.portada as Portada | undefined,
    sobreMi: ajustes.sobre_mi as SobreMi | undefined,
    secciones: ordenarSecciones(ajustes.secciones),
  };
});

export const leerCarrete = () => activos<Foto>("hero_slides");
export const leerTrabajos = () => activos<Trabajo>("works");
export const leerEventos = () => activos<Evento>("events");
export const leerServicios = () => activos<Servicio>("offerings");
export const leerRedes = cache(() => activos<Red>("social_links"));
