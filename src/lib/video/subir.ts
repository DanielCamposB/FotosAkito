// Subida desde el navegador del administrador: el archivo no pasa por el servidor del sitio.
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "@/lib/env";

export const MAXIMO_MB = 50;
const TIPOS: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

const bucket = () => {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key).storage.from("videos");
};

export async function subirVideo(archivo: File): Promise<{ ruta: string } | { error: string }> {
  const extension = TIPOS[archivo.type];
  if (!extension) return { error: "Usa un video MP4 o WebM." };
  if (archivo.size > MAXIMO_MB * 1024 * 1024) return { error: `El video pesa más de ${MAXIMO_MB} MB. Comprímelo o usa un enlace de YouTube o Vimeo.` };
  const ruta = `${crypto.randomUUID()}.${extension}`;
  const { error } = await bucket().upload(ruta, archivo);
  return error ? { error: "No se pudo subir el video. Intenta de nuevo." } : { ruta };
}

export const descartarVideo = (ruta: string) => bucket().remove([ruta]);
