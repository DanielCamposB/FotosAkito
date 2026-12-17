import { useSyncExternalStore } from "react";

const consulta = "(max-width: 767px)";

function suscribir(avisar: () => void) {
  const media = window.matchMedia(consulta);
  media.addEventListener("change", avisar);
  return () => media.removeEventListener("change", avisar);
}

export const useIsMobile = () => useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches, () => false);
