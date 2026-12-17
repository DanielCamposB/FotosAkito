/** Las fotos subidas guardan su ruta en el bucket "publico"; las de muestra, una URL completa. */
export function urlImagen(path: string) {
  if (/^(https?:\/\/|\/)/.test(path)) return path; // URL completa o archivo de public/
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/publico/${path}`;
}
