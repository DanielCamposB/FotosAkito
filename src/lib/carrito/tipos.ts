import { z } from "zod";

export const rutaArchivo = /^pedidos\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/;

export const lineaSchema = z.object({
  variantId: z.guid(),
  cantidad: z.number().int().min(1).max(10000),
  talla: z.string().max(40).default(""),
  color: z.string().max(40).default(""),
  notas: z.string().max(500).default(""),
  archivos: z
    .array(z.object({ ruta: z.string().regex(rutaArchivo), nombre: z.string().max(200) }))
    .max(10)
    .default([]),
  // Foto de un álbum privado que se compra o imprime.
  fotoId: z.guid().optional(),
  // Solo en reservas de eventos; los comentarios van en `notas`.
  reserva: z
    .object({ fecha: z.iso.date(), lugar: z.string().trim().min(3).max(200), horario: z.string().trim().min(1).max(100) })
    .optional(),
});
export const lineasSchema = z.array(lineaSchema).max(200);

export type Linea = z.infer<typeof lineaSchema>;
