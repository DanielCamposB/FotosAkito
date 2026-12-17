// Dónde viven los archivos de video. Para cambiar de proveedor basta con reemplazar este archivo y subir.ts.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AlmacenVideos {
  /** Enlace temporal para reproducir. */
  enlace(ruta: string, segundos: number): Promise<string | undefined>;
  existe(ruta: string): Promise<boolean>;
  borrar(ruta: string): Promise<void>;
}

export function almacen(db: SupabaseClient = createAdminClient()): AlmacenVideos {
  const bucket = db.storage.from("videos");
  return {
    enlace: async (ruta, segundos) => (await bucket.createSignedUrl(ruta, segundos)).data?.signedUrl,
    existe: async (ruta) => Boolean((await bucket.exists(ruta)).data),
    borrar: async (ruta) => {
      await bucket.remove([ruta]);
    },
  };
}
