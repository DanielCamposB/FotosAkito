"use client";

import { useEffect, useRef, useState } from "react";

const ANCHO_MAXIMO = 1920;

/**
 * Elige una foto, la recorta a la proporción pedida y la comprime en el navegador.
 * El resultado queda en un campo de archivo oculto llamado "imagen".
 */
export function ImagenInput({ recorte, actual, onOcupado }: { recorte: number; actual?: string; onOcupado: (v: boolean) => void }) {
  const salida = useRef<HTMLInputElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const turno = useRef(0);
  const [foto, setFoto] = useState<ImageBitmap | null>(null);
  const [ajuste, setAjuste] = useState({ zoom: 1, x: 50, y: 50 });
  const [error, setError] = useState("");

  useEffect(() => {
    const canvas = lienzo.current;
    if (!foto || !canvas) return;
    const base = Math.min(foto.width, foto.height * recorte);
    const w = base / ajuste.zoom;
    const h = w / recorte;
    canvas.width = Math.round(Math.min(ANCHO_MAXIMO, w));
    canvas.height = Math.round(canvas.width / recorte);
    canvas.getContext("2d")!.drawImage(
      foto,
      ((foto.width - w) * ajuste.x) / 100, ((foto.height - h) * ajuste.y) / 100, w, h,
      0, 0, canvas.width, canvas.height,
    );

    const mio = ++turno.current;
    onOcupado(true);
    const entregar = (blob: Blob | null) => {
      if (mio !== turno.current || !blob || !salida.current) return;
      const datos = new DataTransfer();
      datos.items.add(new File([blob], "foto", { type: blob.type }));
      salida.current.files = datos.files;
      onOcupado(false);
    };
    // Algunos navegadores no generan WebP y devuelven PNG: en ese caso se usa JPEG.
    canvas.toBlob((b) => (b?.type === "image/webp" ? entregar(b) : canvas.toBlob(entregar, "image/jpeg", 0.85)), "image/webp", 0.82);
  }, [foto, ajuste, recorte, onOcupado]);

  async function elegir(archivo?: File) {
    if (!archivo) return;
    setError("");
    try {
      setFoto(await createImageBitmap(archivo));
      setAjuste({ zoom: 1, x: 50, y: 50 });
    } catch {
      setError("No se pudo abrir esa imagen. Usa JPG, PNG o WebP.");
    }
  }

  const controles = [
    ["zoom", "Acercar", 1, 3, 0.01],
    ["x", "Mover horizontal", 0, 100, 1],
    ["y", "Mover vertical", 0, 100, 1],
  ] as const;

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-2 text-sm font-medium">
        {actual ? "Cambiar foto" : "Foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="campo" onChange={(e) => elegir(e.target.files?.[0])} />
      </label>
      {error && <p className="text-sm text-laboratorio">{error}</p>}
      <input ref={salida} type="file" name="imagen" className="hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element -- vista previa de la foto ya guardada */}
      {!foto && actual && <img src={actual} alt="Foto actual" className="w-40 object-cover" style={{ aspectRatio: recorte }} />}
      <canvas ref={lienzo} aria-label="Vista previa del recorte" className={foto ? "max-h-80 w-auto max-w-full self-start" : "hidden"} />
      {foto &&
        controles.map(([clave, texto, min, max, paso]) => (
          <label key={clave} className="flex items-center gap-3 text-sm">
            <span className="w-32">{texto}</span>
            <input
              type="range" min={min} max={max} step={paso} value={ajuste[clave]}
              onChange={(e) => setAjuste((a) => ({ ...a, [clave]: Number(e.target.value) }))}
              className="flex-1 accent-tinta"
            />
          </label>
        ))}
    </div>
  );
}
