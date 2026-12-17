"use client";

import Link from "next/link";
import { formatoCLP } from "@/lib/dinero";
import { describirReserva } from "@/lib/fechas";
import type { Item } from "@/lib/carrito/calculo";
import { guardarLineas, leerLineas } from "@/lib/carrito/store";
import type { Linea } from "@/lib/carrito/tipos";

const cambiar = (indice: number, cambios: Partial<Linea>) =>
  guardarLineas(leerLineas().map((l, i) => (i === indice ? { ...l, ...cambios } : l)));
const quitar = (indice: number) => guardarLineas(leerLineas().filter((_, i) => i !== indice));

/** Las líneas del carrito; con `editable` permite cambiar cantidad, talla, color y notas. */
export function Items({ items, editable }: { items: Item[]; editable?: boolean }) {
  return (
    <ul>
      {items.map(({ linea, info, total, error }, i) => (
        <li key={`${linea.variantId}-${i}`} className="border-t border-borde py-4">
          <div className="flex justify-between gap-3">
            <div>
              <p className="font-semibold">
                {info ? <Link href={`/tienda/${info.slug}`} className="hover:underline">{info.producto}</Link> : "Producto no disponible"}
              </p>
              <p className="font-mono text-xs text-plata">
                {info?.variante}
                {!editable && !linea.reserva && ` × ${linea.cantidad}`}
                {items[i].foto && ` · ${items[i].foto}`}
                {linea.talla && ` · Talla ${linea.talla}`}
                {linea.color && ` · ${linea.color}`}
              </p>
              {linea.reserva && <p className="text-xs">{describirReserva(linea.reserva)}</p>}
              {linea.archivos.length > 0 && <p className="text-xs text-plata">{linea.archivos.length} archivo(s) adjunto(s)</p>}
              {!editable && linea.notas && <p className="text-xs text-plata">{linea.notas}</p>}
            </div>
            <p className="font-mono text-sm whitespace-nowrap">{error ? "–" : formatoCLP(total)}</p>
          </div>
          {error && <p role="alert" className="mt-1 text-sm text-laboratorio">{error}</p>}
          {editable && info && (
            <div className="mt-3 flex flex-wrap items-end gap-3 text-sm">
              {!linea.reserva && info.kind !== "digital" && <label className="flex flex-col gap-1">
                Cantidad
                <input
                  type="number" min={info.modo === "por_unidad" ? (info.minimo ?? 1) : 1} max={10000} className="campo w-24 py-1.5"
                  value={linea.cantidad}
                  onChange={(e) => cambiar(i, { cantidad: Math.min(10000, Math.max(1, Math.floor(Number(e.target.value)) || 1)) })}
                />
              </label>}
              {(["tallas", "colores"] as const).map((grupo) => {
                const campo = grupo === "tallas" ? "talla" : "color";
                return info[grupo].length > 0 && (
                  <label key={grupo} className="flex flex-col gap-1">
                    {grupo === "tallas" ? "Talla" : "Color"}
                    <select className="campo w-auto py-1.5" value={linea[campo]} onChange={(e) => cambiar(i, { [campo]: e.target.value })}>
                      {!info[grupo].includes(linea[campo]) && <option value={linea[campo]}>Elegir…</option>}
                      {info[grupo].map((v) => <option key={v}>{v}</option>)}
                    </select>
                  </label>
                );
              })}
              <label className="flex w-full flex-col gap-1">
                Notas (opcional)
                <input className="campo py-1.5" maxLength={500} value={linea.notas} onChange={(e) => cambiar(i, { notas: e.target.value })} />
              </label>
            </div>
          )}
          <button type="button" onClick={() => quitar(i)} className="boton-borde boton-chico mt-2">Quitar</button>
        </li>
      ))}
    </ul>
  );
}
