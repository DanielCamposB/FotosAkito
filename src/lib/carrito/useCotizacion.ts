"use client";

import { useEffect, useState } from "react";
import { cotizarCarrito } from "./acciones";
import type { Cotizacion, Opciones } from "./servidor";
import { useCarrito } from "./store";

/** Precios vigentes del carrito, calculados en el servidor. */
export function useCotizacion({ codigo = "", entrega = "retiro", zonaId = "" }: Opciones = {}) {
  const lineas = useCarrito();
  const [resultado, setResultado] = useState<{ clave: string; datos?: Cotizacion; fallo?: boolean }>({ clave: "" });
  const clave = JSON.stringify([lineas, codigo, entrega, zonaId]);

  useEffect(() => {
    if (lineas.length === 0) return;
    let vigente = true;
    const espera = setTimeout(async () => {
      try {
        const datos = await cotizarCarrito(lineas, { codigo, entrega, zonaId });
        if (vigente) setResultado({ clave, datos });
      } catch {
        if (vigente) setResultado({ clave, fallo: true });
      }
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [clave, lineas, codigo, entrega, zonaId]);

  return {
    lineas,
    cotizacion: lineas.length ? resultado.datos : undefined,
    cargando: lineas.length > 0 && resultado.clave !== clave,
    fallo: resultado.clave === clave && resultado.fallo,
  };
}
