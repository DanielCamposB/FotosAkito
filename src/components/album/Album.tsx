/* eslint-disable @next/next/no-img-element -- enlaces temporales: no conviene optimizarlos ni guardarlos en caché */
"use client";

import { useRef, useState } from "react";
import { abrirCarrito, agregarLinea } from "@/lib/carrito/store";
import { formatoCLP } from "@/lib/dinero";

export type FotoAlbum = { id: string; nombre: string; src: string };
export type Formato = { id: string; nombre: string; precio: number; digital: boolean };

export function Album({ fotos, formatos, descargable }: { fotos: FotoAlbum[]; formatos: Formato[]; descargable: boolean }) {
  const visor = useRef<HTMLDialogElement>(null);
  const [indice, setIndice] = useState(0);
  const [elegidas, setElegidas] = useState<Set<string>>(new Set());
  const [formatoId, setFormatoId] = useState(formatos[0]?.id);
  const [cantidad, setCantidad] = useState("1");
  const actual = fotos[indice];
  const formato = formatos.find((f) => f.id === formatoId);
  const copias = formato?.digital ? 1 : Math.min(100, Math.max(1, Math.floor(Number(cantidad)) || 1));
  const saltar = (paso: number) => setIndice((i) => (i + paso + fotos.length) % fotos.length);
  const alternar = (id: string) =>
    setElegidas((antes) => {
      const ahora = new Set(antes);
      if (!ahora.delete(id)) ahora.add(id);
      return ahora;
    });
  const boton = "boton-borde";

  function agregar() {
    for (const fotoId of elegidas) {
      agregarLinea({ variantId: formato!.id, fotoId, cantidad: copias, talla: "", color: "", notas: "", archivos: [] });
    }
    setElegidas(new Set());
    abrirCarrito();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className={boton} onClick={() => setElegidas(new Set(fotos.map((f) => f.id)))}>Elegir todas</button>
        {elegidas.size > 0 && <button type="button" className={boton} onClick={() => setElegidas(new Set())}>Quitar selección</button>}
      </div>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {fotos.map((foto, i) => (
          <li key={foto.id} className={`relative border-2 ${elegidas.has(foto.id) ? "border-espuma" : "border-transparent"}`}>
            <button type="button" className="block w-full cursor-pointer" aria-label={`Ampliar ${foto.nombre}`} onClick={() => { setIndice(i); visor.current?.showModal(); }}>
              <img src={foto.src} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
            </button>
            <div className="flex items-center justify-between gap-2 py-1 text-xs">
              <label className="flex min-w-0 cursor-pointer items-center gap-2 py-1">
                <input type="checkbox" className="size-5 shrink-0 accent-laboratorio" checked={elegidas.has(foto.id)} onChange={() => alternar(foto.id)} />
                <span className="truncate font-mono">{foto.nombre}</span>
              </label>
              {descargable && <a className="underline" href={`/api/fotos/${foto.id}`}>Descargar</a>}
            </div>
          </li>
        ))}
      </ul>

      {elegidas.size > 0 && formato && (
        <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-end gap-3 border-t border-espuma bg-cuarto py-3">
          <p className="w-full text-sm" role="status">{elegidas.size} foto(s) elegida(s) · {formatoCLP(formato.precio * copias * elegidas.size)}</p>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Formato
            <select className="campo py-2 text-tinta" value={formatoId} onChange={(e) => setFormatoId(e.target.value)}>
              {formatos.map((f) => <option key={f.id} value={f.id}>{f.nombre}: {formatoCLP(f.precio)}</option>)}
            </select>
          </label>
          {!formato.digital && (
            <label className="flex flex-col gap-1 text-sm">
              Copias de cada una
              <input type="number" min={1} max={100} className="campo w-24 py-2 text-tinta" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </label>
          )}
          <button type="button" className="boton" onClick={agregar}>Agregar al carrito</button>
        </div>
      )}

      {actual && (
        <dialog
          ref={visor} aria-label={actual.nombre}
          onKeyDown={(e) => { if (e.key === "ArrowRight") saltar(1); if (e.key === "ArrowLeft") saltar(-1); }}
          className="m-0 h-dvh max-h-none w-screen max-w-none bg-cuarto p-4 text-espuma backdrop:bg-cuarto"
        >
          <div className="flex h-full flex-col gap-3">
            <img src={actual.src} alt={actual.nombre} className="min-h-0 flex-1 object-contain" />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <p className="w-full text-center font-mono text-xs">{actual.nombre}</p>
              <button type="button" className={boton} onClick={() => saltar(-1)}>Anterior</button>
              <button type="button" className={boton} aria-pressed={elegidas.has(actual.id)} onClick={() => alternar(actual.id)}>
                {elegidas.has(actual.id) ? "Elegida ✓" : "Elegir"}
              </button>
              <button type="button" className={boton} onClick={() => visor.current?.close()}>Cerrar</button>
              <button type="button" className={boton} onClick={() => saltar(1)}>Siguiente</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
