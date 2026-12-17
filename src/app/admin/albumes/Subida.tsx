"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "@/lib/env";

const TIPOS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/** Copia JPEG con el lado mayor limitado y, para las vistas, marca de agua. */
async function copia(foto: ImageBitmap, lado: number, calidad: number, marca: boolean) {
  const escala = Math.min(1, lado / Math.max(foto.width, foto.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(foto.width * escala);
  lienzo.height = Math.round(foto.height * escala);
  const c = lienzo.getContext("2d")!;
  c.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
  if (marca) {
    const tamano = Math.round(lienzo.width / 14);
    c.font = `700 ${tamano}px sans-serif`;
    c.textAlign = "center";
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.strokeStyle = "rgba(0,0,0,0.25)";
    c.translate(lienzo.width / 2, lienzo.height / 2);
    c.rotate(-Math.PI / 7);
    const alcance = Math.max(lienzo.width, lienzo.height);
    for (let y = -alcance; y <= alcance; y += tamano * 3) {
      for (let x = -alcance; x <= alcance; x += tamano * 9) {
        c.strokeText("FOTOS AKITO", x, y);
        c.fillText("FOTOS AKITO", x, y);
      }
    }
  }
  return new Promise<Blob>((ok, no) => lienzo.toBlob((b) => (b ? ok(b) : no(new Error("sin copia"))), "image/jpeg", calidad));
}

export function Subida({ albumId }: { albumId: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);

  async function subir(archivos: File[]) {
    if (!archivos.length) return;
    setOcupado(true);
    setErrores([]);
    const { url, key } = supabaseEnv();
    // Usa la sesión del administrador: el almacenamiento solo le permite escribir a él.
    const db = createBrowserClient(url, key);
    const fallos: string[] = [];

    for (const [i, archivo] of archivos.entries()) {
      setEstado(`Subiendo ${i + 1} de ${archivos.length}: ${archivo.name}`);
      const extension = TIPOS[archivo.type as keyof typeof TIPOS];
      if (!extension || archivo.size > 25 * 1024 * 1024) {
        fallos.push(`${archivo.name}: usa JPG, PNG o WebP de hasta 25 MB.`);
        continue;
      }
      try {
        const foto = await createImageBitmap(archivo);
        const [estandar, vista] = [await copia(foto, 2048, 0.88, false), await copia(foto, 1000, 0.7, true)];
        foto.close();
        const base = `${albumId}/${crypto.randomUUID()}`;
        const rutas = { original_path: `${base}.${extension}`, standard_path: `${base}-2048.jpg`, preview_path: `${base}.jpg` };
        const subidas = [
          await db.storage.from("album-originales").upload(rutas.original_path, archivo),
          await db.storage.from("album-originales").upload(rutas.standard_path, estandar),
          await db.storage.from("album-vistas").upload(rutas.preview_path, vista),
        ];
        const error = subidas.find((s) => s.error)?.error ??
          (await db.from("album_photos").insert({ album_id: albumId, name: archivo.name.slice(0, 120), ...rutas })).error;
        if (error) throw error;
      } catch {
        fallos.push(`${archivo.name}: no se pudo subir.`);
      }
    }
    setErrores(fallos);
    setEstado(`Listo: ${archivos.length - fallos.length} de ${archivos.length} fotos.`);
    setOcupado(false);
    router.refresh();
  }

  return (
    <div>
      <label className="flex flex-col gap-2 text-sm font-medium">
        Subir fotos (puedes elegir muchas a la vez)
        <input
          type="file" multiple accept="image/jpeg,image/png,image/webp" className="campo" disabled={ocupado}
          onChange={(e) => {
            subir([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
      <p role="status" className="mt-2 text-sm">{estado}</p>
      {errores.map((e) => <p key={e} role="alert" className="text-sm text-laboratorio">{e}</p>)}
    </div>
  );
}
