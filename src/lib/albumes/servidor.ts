import "server-only";
import { cookies } from "next/headers";
import { hoyChile } from "@/lib/fechas";
import { createAdminClient } from "@/lib/supabase/admin";
import { albumDeSesion, sesionValida } from "./clave";

export const COOKIE_ALBUM = "album";

export const disponible = (a: { is_active: boolean; expires_at: string | null }) =>
  a.is_active && (!a.expires_at || a.expires_at >= hoyChile());

/** El álbum que este visitante abrió con su clave, si sigue vigente. */
export async function albumAbierto() {
  const token = (await cookies()).get(COOKIE_ALBUM)?.value;
  if (!token || !/^[0-9a-f-]{36}\./.test(token)) return null;
  const { data } = await createAdminClient()
    .from("albums")
    .select("id, title, code_hash, expires_at, allow_download, is_active")
    .eq("id", albumDeSesion(token))
    .maybeSingle();
  return data && disponible(data) && sesionValida(token, data.code_hash, Date.now()) ? data : null;
}

/** Enlace temporal a un archivo privado; `descargar` fuerza la descarga con ese nombre. */
export async function enlaceTemporal(bucket: "album-originales" | "album-vistas", ruta: string, segundos: number, descargar?: string) {
  const { data } = await createAdminClient().storage.from(bucket).createSignedUrl(ruta, segundos, descargar ? { download: descargar } : undefined);
  return data?.signedUrl;
}
