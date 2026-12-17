"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { descartarVideo, MAXIMO_MB, subirVideo } from "@/lib/video/subir";
import { guardarVideo } from "./actions";

export type DatosVideo = { id: string; title: string; description: string; source: "archivo" | "enlace"; url: string | null; is_active: boolean };

export function VideoForm({ video }: { video?: DatosVideo }) {
  const router = useRouter();
  const [source, setSource] = useState(video?.source ?? "archivo");
  const [archivo, setArchivo] = useState<File>();
  const [estado, setEstado] = useState<{ texto?: string; error?: boolean }>({});
  const [ocupado, empezar] = useTransition();
  const etiqueta = "flex flex-col gap-2 text-sm font-medium";

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    empezar(async () => {
      let ruta = "";
      if (source === "archivo" && archivo) {
        setEstado({ texto: "Subiendo el video…" });
        const subida = await subirVideo(archivo);
        if ("error" in subida) return setEstado({ texto: subida.error, error: true });
        ruta = subida.ruta;
      }
      datos.set("path", ruta);
      const r = await guardarVideo(datos);
      if ("error" in r) {
        if (ruta) await descartarVideo(ruta);
        return setEstado({ texto: r.error, error: true });
      }
      setEstado({ texto: "Cambios guardados." });
      if (!video) return router.push(`/admin/videos/${r.id}`);
      setArchivo(undefined);
      const campo = formulario.querySelector<HTMLInputElement>("input[type=file]");
      if (campo) campo.value = "";
      router.refresh();
    });
  }

  return (
    <form onSubmit={enviar} className="flex max-w-md flex-col gap-4">
      {video && <input type="hidden" name="id" value={video.id} />}
      <label className={etiqueta}>Título (lo ve quien escanea)<input className="campo" name="title" required maxLength={120} defaultValue={video?.title} /></label>
      <label className={etiqueta}>Descripción (opcional)<textarea className="campo" name="description" rows={3} maxLength={500} defaultValue={video?.description} /></label>
      <fieldset className="flex flex-wrap gap-4 text-sm">
        <legend className="mb-2 font-medium">¿De dónde sale el video?</legend>
        {([["archivo", "Subir archivo"], ["enlace", "Enlace de YouTube o Vimeo"]] as const).map(([valor, texto]) => (
          <label key={valor} className="flex items-center gap-2">
            <input type="radio" name="source" value={valor} checked={source === valor} onChange={() => setSource(valor)} className="size-4 accent-tinta" />
            {texto}
          </label>
        ))}
      </fieldset>
      {source === "archivo" ? (
        <label className={etiqueta}>
          {video?.source === "archivo" ? "Reemplazar el archivo (opcional)" : "Archivo"}: MP4 o WebM, hasta {MAXIMO_MB} MB
          <input type="file" accept="video/mp4,video/webm" className="campo" onChange={(e) => setArchivo(e.target.files?.[0])} />
        </label>
      ) : (
        <label className={etiqueta}>Enlace<input className="campo" name="url" type="url" required maxLength={300} defaultValue={video?.url ?? ""} /></label>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" className="size-4 accent-tinta" defaultChecked={video?.is_active ?? true} />
        Video activo
      </label>
      <button className="boton self-start" disabled={ocupado}>{ocupado ? "Guardando…" : video ? "Guardar cambios" : "Crear video"}</button>
      <p role="status" className={`text-sm ${estado.error ? "text-laboratorio" : ""}`}>{estado.texto}</p>
    </form>
  );
}
