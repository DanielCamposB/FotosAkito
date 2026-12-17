import "server-only";
import { cookies } from "next/headers";
import { hoyChile } from "@/lib/fechas";
import { createAdminClient } from "@/lib/supabase/admin";
import { albumDeSesion, sesionValida } from "./clave";

export const COOKIE_ALBUM = "album";

export const disponible = (a: { is_active: boolean; expires_at: string | null }) =>
  a.is_active && (!a.expires_at || a.expires_at >= hoyChile());

async function tokenAlbum() {
  const token = (await cookies()).get(COOKIE_ALBUM)?.value;
  return token && /^[0-9a-f-]{36}\./.test(token) ? token : null;
}

/** El id del álbum que dice la cookie, todavía sin validar: solo sirve para adelantar consultas. */
export async function albumPedido() {
  const token = await tokenAlbum();
  return token ? albumDeSesion(token) : null;
}

/** El álbum que este visitante abrió con su clave, si sigue vigente. */
export async function albumAbierto() {
  const token = await tokenAlbum();
  if (!token) return null;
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
