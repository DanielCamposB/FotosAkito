import { describe, expect, it } from "vitest";
import { mover, ordenarSecciones } from "./ajustes";
import { colecciones } from "./colecciones";

describe("contenido", () => {
  it("respeta el orden guardado y agrega las secciones que faltan", () => {
    const r = ordenarSecciones([{ id: "contacto", activa: false }, { id: "no-existe" }]);
    expect(r[0]).toEqual({ id: "contacto", activa: false });
    expect(r).toHaveLength(5);
  });

  it("mueve una posición y no se sale de la lista", () => {
    expect(mover([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(mover([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });

  it("exige enlaces https en redes sociales", () => {
    const { schema } = colecciones.redes;
    expect(schema.safeParse({ network: "X", url: "javascript:alert(1)" }).success).toBe(false);
    expect(schema.safeParse({ network: "Instagram", url: "https://instagram.com/fotosakito" }).success).toBe(true);
  });
});
