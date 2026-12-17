"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { IconShoppingCart } from "@tabler/icons-react";
import { guardarCarrito, leerCarritoGuardado } from "@/lib/carrito/acciones";
import { abrirCarrito, guardarLineas, leerLineas, useCarrito } from "@/lib/carrito/store";
import { useCotizacion } from "@/lib/carrito/useCotizacion";
import { Items } from "./Items";
import { Totales } from "./Totales";

export function CarritoBoton({ className = "" }: { className?: string }) {
  const lineas = useCarrito();
  return (
    <button
      type="button" onClick={abrirCarrito} data-nombre="Carrito" className={`icono-nav con-nombre ${className}`}
      aria-label={lineas.length > 0 ? `Carrito (${lineas.length})` : "Carrito"}
    >
      <IconShoppingCart size={22} aria-hidden="true" />
      {lineas.length > 0 && (
        <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-coral font-mono text-[11px] font-bold text-white">{lineas.length}</span>
      )}
    </button>
  );
}

/** Cajón lateral. Además sincroniza el carrito con la cuenta, si hay sesión. */
export function CarritoCajon({ conSesion }: { conSesion: boolean }) {
  const cajon = useRef<HTMLDialogElement>(null);
  const lineas = useCarrito();
  const listo = useRef(false);
  const ruta = usePathname();
  const { cotizacion, fallo } = useCotizacion();

  useEffect(() => {
    const abrir = () => cajon.current?.showModal();
    window.addEventListener("abrir-carrito", abrir);
    return () => window.removeEventListener("abrir-carrito", abrir);
  }, []);
  useEffect(() => cajon.current?.close(), [ruta]);

  useEffect(() => {
    if (!conSesion) return;
    if (listo.current) {
      const espera = setTimeout(() => guardarCarrito(lineas), 600);
      return () => clearTimeout(espera);
    }
    // Primera vez: si este equipo no tiene carrito, se recupera el de la cuenta.
    leerCarritoGuardado().then((guardadas) => {
      listo.current = true;
      if (leerLineas().length === 0 && guardadas.length) guardarLineas(guardadas);
    });
  }, [conSesion, lineas]);

  return (
    <dialog
      ref={cajon}
      aria-label="Carrito"
      onClick={(e) => e.target === cajon.current && cajon.current.close()}
      className="m-0 ml-auto h-dvh max-h-none w-[min(100vw,26rem)] bg-fibra p-0 text-tinta backdrop:bg-black/50"
    >
      <div className="flex h-full flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="titulo text-2xl">Carrito</h2>
          <button type="button" className="boton-borde boton-chico" onClick={() => cajon.current?.close()}>Cerrar</button>
        </div>
        {lineas.length === 0 ? (
          <>
            <p className="text-plata">Todavía no agregas nada.</p>
            <Link href="/tienda" className="boton self-start">Ir a la tienda</Link>
          </>
        ) : !cotizacion ? (
          <p className="text-plata" role="status">{fallo ? "No pudimos calcular el carrito. Recarga la página." : "Calculando…"}</p>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto"><Items items={cotizacion.items} /></div>
            <Totales {...cotizacion} />
            <Link href="/carrito" className="text-center text-sm underline">Ver y editar el carrito</Link>
            <Link href="/checkout" className="boton text-center">Ir a pagar</Link>
          </>
        )}
      </div>
    </dialog>
  );
}
