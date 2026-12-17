import { beforeAll, describe, expect, it } from "vitest";
import { cifrar, descifrar, firmarSesion, huella, nuevaClave, sesionValida } from "./clave";

beforeAll(() => {
  process.env.ALBUM_SECRET = "x".repeat(40);
});

describe("claves de álbum", () => {
  it("se escriben de cualquier forma y se recuperan", () => {
    const clave = nuevaClave();
    expect(clave).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(huella(clave.toLowerCase().replace("-", " "))).toBe(huella(clave));
    expect(descifrar(cifrar(clave))).toBe(clave);
  });
  it("la sesión vence, no se falsifica y se cae al cambiar la clave", () => {
    const t = firmarSesion("album", "hash1", 1000);
    expect(sesionValida(t, "hash1", 500)).toBe(true);
    expect(sesionValida(t, "hash1", 2000)).toBe(false);
    expect(sesionValida(t, "hash2", 500)).toBe(false);
    expect(sesionValida(t.replace("album", "otro"), "hash1", 500)).toBe(false);
  });
});
