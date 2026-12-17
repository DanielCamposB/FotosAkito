"use client";

import { useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "@tabler/icons-react";

export type Modo = "light" | "dark";

const leer = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light") as Modo;

function suscribir(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observador.disconnect();
}

/** Modo actual de la página; lo fija el script del diseño base antes del primer pintado. */
export const useModo = () => useSyncExternalStore(suscribir, leer, () => "light" as Modo);

export function BotonTema({ className = "" }: { className?: string }) {
  function cambiar() {
    const nuevo: Modo = leer() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem("tema", nuevo);
    } catch {
      // Navegación privada: el cambio vale solo en esta visita.
    }
  }
  return (
    <button
      type="button"
      onClick={cambiar}
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro u oscuro"
      className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-current transition-transform hover:rotate-12 ${className}`}
    >
      <IconMoon size={18} className="dark:hidden" />
      <IconSun size={18} className="hidden dark:block" />
    </button>
  );
}
