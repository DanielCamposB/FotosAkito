import { z } from "zod";

export const contactoSchema = z.object({
  whatsapp: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(/^\+569\d{8}$/, "Usa el formato +56 9 1234 5678")),
  email: z.string().trim().pipe(z.email("Correo no válido")),
  direccion: z.string().trim().min(3, "Escribe la dirección").max(200),
});

export type Contacto = z.infer<typeof contactoSchema>;
