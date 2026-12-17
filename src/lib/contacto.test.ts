import { describe, expect, it } from "vitest";
import { contactoSchema } from "./contacto";

const base = {
  whatsapp: "+56 9 9488 4052",
  email: "fotosakito@gmail.com",
  direccion: "El Manatí 240, Algarrobo",
};

describe("contactoSchema", () => {
  it("normaliza el WhatsApp", () => {
    const r = contactoSchema.parse(base);
    expect(r.whatsapp).toBe("+56994884052");
  });

  it("rechaza un teléfono incompleto y un correo inválido", () => {
    expect(contactoSchema.safeParse({ ...base, whatsapp: "12345" }).success).toBe(false);
    expect(contactoSchema.safeParse({ ...base, email: "hola" }).success).toBe(false);
  });
});
