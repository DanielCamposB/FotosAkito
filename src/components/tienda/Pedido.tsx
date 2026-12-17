"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { firmarSubida } from "@/lib/carrito/acciones";
import { sePuedeComprar } from "@/lib/carrito/calculo";
import { abrirCarrito, agregarLinea } from "@/lib/carrito/store";
import type { Linea } from "@/lib/carrito/tipos";
import { supabaseEnv } from "@/lib/env";
import type { Producto } from "@/lib/tienda/leer";
import { describirPrecio } from "@/lib/tienda/precios";
import { enlaceWhatsapp } from "@/lib/whatsapp";

/** Elección de variante y agregado al carrito. Lo que no se vende en línea se pide por WhatsApp. */
export function Pedido({ producto, whatsapp }: { producto: Producto; whatsapp?: string }) {
  const [varianteId, setVarianteId] = useState(producto.variantes[0]?.id);
  const [talla, setTalla] = useState(producto.tallas[0] ?? "");
  const [color, setColor] = useState(producto.colores[0] ?? "");
  const [cantidad, setCantidad] = useState("");
  const [notas, setNotas] = useState("");
  const [archivos, setArchivos] = useState<Linea["archivos"]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const variante = producto.variantes.find((v) => v.id === varianteId);
  if (!variante) return <p className="text-plata">Este producto todavía no tiene precios publicados.</p>;

  const esEvento = producto.categoria.kind === "evento";
  const esDigital = producto.categoria.kind === "digital";
  const enLinea = sePuedeComprar({ modo: variante.pricing_mode, precio: variante.price_clp });
  const porUnidad = variante.pricing_mode === "por_unidad";
  const minimo = porUnidad ? (variante.min_quantity ?? 1) : 1;
  const unidades = Math.floor(Number(cantidad)) || minimo;

  const mensaje = [
    `Hola, ${esEvento ? "quiero reservar" : "quiero pedir"}: ${producto.name} (${variante.name}, ${describirPrecio(variante)}).`,
    talla && `Talla: ${talla}.`,
    color && `Color: ${color}.`,
  ].filter(Boolean).join(" ");

  async function subir(lista: File[]) {
    if (!lista.length) return;
    setError("");
    setSubiendo(true);
    const { url, key } = supabaseEnv();
    const almacen = createClient(url, key, { auth: { persistSession: false } }).storage.from("disenos");
    const nuevos = [...archivos];
    for (const archivo of lista.slice(0, 10 - archivos.length)) {
      const firma = await firmarSubida(archivo.type, archivo.size);
      if (!firma.ruta || !firma.token) {
        setError(`${archivo.name}: ${firma.error}`);
        continue;
      }
      const { error } = await almacen.uploadToSignedUrl(firma.ruta, firma.token, archivo);
      if (error) setError(`No se pudo subir ${archivo.name}.`);
      else nuevos.push({ ruta: firma.ruta, nombre: archivo.name.slice(0, 200) });
    }
    setArchivos(nuevos);
    setSubiendo(false);
  }

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (unidades < minimo) return setError(`El mínimo es ${minimo} unidades.`);
    agregarLinea({ variantId: variante!.id, cantidad: unidades, talla, color, notas: notas.trim(), archivos });
    setArchivos([]);
    setNotas("");
    setCantidad("");
    setError("");
    abrirCarrito();
  }

  const selector = (etiqueta: string, valores: string[], valor: string, cambiar: (v: string) => void) =>
    valores.length > 0 && (
      <label className="flex flex-col gap-2 text-sm font-medium">
        {etiqueta}
        <select className="campo" value={valor} onChange={(e) => cambiar(e.target.value)}>
          {valores.map((v) => <option key={v}>{v}</option>)}
        </select>
      </label>
    );

  return (
    <form onSubmit={agregar} className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{esEvento ? "Tipo de evento (precio por día)" : "Elige una opción"}</legend>
        {producto.variantes.map((v) => (
          <label key={v.id} className="flex cursor-pointer flex-wrap items-baseline gap-x-3 border-t border-borde py-3 has-checked:border-tinta">
            <input type="radio" name="variante" checked={v.id === varianteId} onChange={() => setVarianteId(v.id)} className="accent-tinta" />
            <span className="flex-1 font-semibold">
              {v.name}
              {v.photos_included && <span className="block text-xs font-normal text-plata">Incluye {v.photos_included} fotos</span>}
            </span>
            <span className="font-mono text-sm">{describirPrecio(v)}</span>
            {v.is_test_price && <span className="w-full text-right font-mono text-xs text-laboratorio">Precio de prueba</span>}
          </label>
        ))}
      </fieldset>
      {selector("Talla", producto.tallas, talla, setTalla)}
      {selector("Color", producto.colores, color, setColor)}

      {enLinea && esDigital ? (
        <>
          <p className="text-sm text-plata">Las fotos se eligen desde tu álbum privado.</p>
          <Link className="boton self-start" href="/fotos">Abrir mi álbum</Link>
        </>
      ) : enLinea && esEvento ? (
        <Link className="boton self-start" href={`/reservar?tipo=${variante.id}`}>Elegir fecha</Link>
      ) : enLinea ? (
        <>
          <label className="flex flex-col gap-2 text-sm font-medium">
            {porUnidad ? `Unidades (mínimo ${minimo})` : "Cantidad"}
            <input type="number" min={minimo} max={10000} placeholder={String(minimo)} className="campo w-32" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </label>
          {producto.allows_design && (
            <>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Tus fotos o diseño (JPG, PNG, WebP o PDF, hasta 10 archivos de 10 MB)
                <input
                  type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="campo" disabled={subiendo}
                  onChange={(e) => {
                    // La lista se copia antes de limpiar el campo, que la vaciaría.
                    subir([...(e.target.files ?? [])]);
                    e.target.value = "";
                  }}
                />
              </label>
              {archivos.length > 0 && (
                <ul className="text-sm">
                  {archivos.map((a) => (
                    <li key={a.ruta} className="flex justify-between gap-3 py-1">
                      <span className="truncate">{a.nombre}</span>
                      <button type="button" className="boton-borde boton-chico" onClick={() => setArchivos(archivos.filter((x) => x.ruta !== a.ruta))}>Quitar</button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-sm text-plata">Si son muchas fotos, puedes enviarlas después por WhatsApp.</p>
            </>
          )}
          <label className="flex flex-col gap-2 text-sm font-medium">
            Instrucciones (opcional)
            <textarea rows={2} maxLength={500} className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-laboratorio">{error}</p>}
          <button className="boton self-start" disabled={subiendo}>{subiendo ? "Subiendo…" : "Agregar al carrito"}</button>
        </>
      ) : (
        <>
          <a className="boton self-start" href={enlaceWhatsapp(whatsapp, mensaje)}>
            {variante.pricing_mode === "cotizar" ? "Cotizar por WhatsApp" : "Pedir por WhatsApp"}
          </a>
        </>
      )}
    </form>
  );
}
