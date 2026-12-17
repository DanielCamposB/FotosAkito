import { describe, expect, it } from "vitest";
import { datosNegocio } from "./seo";

describe("datos del negocio", () => {
  const contacto = { whatsapp: "+56912345678", email: "a@b.cl", direccion: "Calle </script> 1" };

  it("no deja cerrar la etiqueta y omite WhatsApp de los perfiles", () => {
    const json = datosNegocio("https://sitio.cl", contacto, ["https://instagram.com/x", "https://wa.me/569"]);
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json).address.streetAddress).toBe(contacto.direccion);
    expect(JSON.parse(json).sameAs).toEqual(["https://instagram.com/x"]);
  });
});
