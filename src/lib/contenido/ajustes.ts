import { z } from "zod";

export const portadaSchema = z.object({
  titulo: z.string().trim().min(1, "Escribe el título").max(60, "Máximo 60 caracteres"),
  nombre: z.string().trim().max(80, "Máximo 80 caracteres"),
});

export const sobreMiSchema = z.object({
  titulo: z.string().trim().min(1, "Escribe el título").max(60, "Máximo 60 caracteres"),
  texto: z.string().trim().max(2000, "Máximo 2.000 caracteres"),
  alt: z.string().trim().max(120, "Máximo 120 caracteres"),
});

export type Portada = z.infer<typeof portadaSchema>;
export type SobreMi = z.infer<typeof sobreMiSchema> & { image_path: string };

export const nombresSecciones = {
  trabajos: "Últimos trabajos",
  eventos: "Eventos y actividades",
  ofrezco: "Qué ofrezco",
  sobre_mi: "Sobre mí",
  contacto: "Contacto y redes",
} as const;

export type SeccionId = keyof typeof nombresSecciones;
export type Seccion = { id: SeccionId; activa: boolean };

/** Completa lo guardado con las secciones que falten y descarta las desconocidas. */
export function ordenarSecciones(guardadas: unknown): Seccion[] {
  const lista = (Array.isArray(guardadas) ? guardadas : []).filter(
    (s): s is Seccion => typeof s?.id === "string" && Object.hasOwn(nombresSecciones, s.id),
  );
  const faltan = (Object.keys(nombresSecciones) as SeccionId[])
    .filter((id) => !lista.some((s) => s.id === id))
    .map((id) => ({ id, activa: true }));
  return [...lista.map((s) => ({ id: s.id, activa: s.activa !== false })), ...faltan];
}

/** Sube o baja un elemento una posición; fuera de rango devuelve la lista igual. */
export function mover<T>(lista: T[], indice: number, paso: -1 | 1): T[] {
  const destino = indice + paso;
  if (indice < 0 || destino < 0 || destino >= lista.length) return lista;
  const copia = [...lista];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}
