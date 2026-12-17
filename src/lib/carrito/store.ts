"use client";

import { useSyncExternalStore } from "react";
import { lineaSchema, type Linea } from "./tipos";

const CLAVE = "fotosakito.carrito";
const VACIO: Linea[] = [];
let cache: Linea[] | null = null;
const oyentes = new Set<() => void>();

export function leerLineas(): Linea[] {
  if (cache) return cache;
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    // Una línea dañada o antigua se descarta sin perder el resto.
    cache = (Array.isArray(crudo) ? crudo : []).flatMap((l) => lineaSchema.safeParse(l).data ?? []);
  } catch {
    cache = [];
  }
  return cache;
}

export function guardarLineas(lineas: Linea[]) {
  cache = lineas;
  localStorage.setItem(CLAVE, JSON.stringify(lineas));
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  oyentes.add(f);
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE) return;
    cache = null;
    f();
  };
  window.addEventListener("storage", otraPestana);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", otraPestana);
  };
}

export const useCarrito = () => useSyncExternalStore(suscribir, leerLineas, () => VACIO);

export function agregarLinea(nueva: Linea) {
  const lineas = leerLineas();
  // Un evento por día: elegir otra vez la misma fecha reemplaza la anterior.
  if (nueva.reserva) return guardarLineas([...lineas.filter((l) => l.reserva?.fecha !== nueva.reserva!.fecha), nueva]);
  const igual = lineas.findIndex(
    (l) =>
      l.variantId === nueva.variantId && l.fotoId === nueva.fotoId && l.talla === nueva.talla && l.color === nueva.color &&
      l.notas === nueva.notas && !l.archivos.length && !nueva.archivos.length,
  );
  // Una foto digital se compra una sola vez.
  guardarLineas(
    igual < 0 ? [...lineas, nueva] : lineas.map((l, i) => (i === igual ? { ...l, cantidad: l.cantidad + nueva.cantidad } : l)),
  );
}

export const abrirCarrito = () => window.dispatchEvent(new Event("abrir-carrito"));
