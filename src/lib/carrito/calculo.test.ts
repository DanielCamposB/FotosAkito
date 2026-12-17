import { describe, expect, it } from "vitest";
import { aplicarCupon, calcularItem, type Cupon, type InfoVariante } from "./calculo";
import { lineaSchema } from "./tipos";

const info: InfoVariante = {
  id: "80000000-0000-0000-0000-000000000009",
  producto: "Llavero", variante: "Más de 30", slug: "llavero", kind: "pack", modo: "por_unidad",
  precio: 2000, minimo: 31, tallas: [], colores: [], admiteArchivos: true, altaResolucion: true,
};
const linea = lineaSchema.parse({ variantId: info.id, cantidad: 31 });

describe("carrito", () => {
  it("cobra por unidad y exige el mínimo", () => {
    expect(calcularItem(linea, info).total).toBe(62000);
    expect(calcularItem({ ...linea, cantidad: 30 }, info).error).toContain("31");
  });

  it("no deja comprar lo que no se vende en línea", () => {
    expect(calcularItem(linea, { ...info, modo: "cotizar", precio: null }).error).toBeDefined();
    expect(calcularItem(linea, { ...info, kind: "evento" }).error).toBeDefined();
    const reserva = { fecha: "2099-01-01", lugar: "Algarrobo", horario: "18:00" };
    expect(calcularItem({ ...linea, cantidad: 1, reserva }, { ...info, kind: "evento", modo: "fijo" }).error).toBeUndefined();
    expect(calcularItem(linea, undefined).error).toBeDefined();
  });

  it("exige una talla válida", () => {
    expect(calcularItem({ ...linea, talla: "XXL" }, { ...info, tallas: ["S"] }).error).toContain("talla");
  });

  it("rechaza rutas de archivo arbitrarias", () => {
    const r = lineaSchema.safeParse({ variantId: info.id, cantidad: 1, archivos: [{ ruta: "../x.jpg", nombre: "x" }] });
    expect(r.success).toBe(false);
  });
});

describe("cupones", () => {
  const cupon: Cupon = { code: "A", kind: "porcentaje", value: 10, min_total: 10000, max_uses: 2, uses: 0, ends_at: "2026-12-31", is_active: true };

  it("descuenta sin pasar del subtotal", () => {
    expect(aplicarCupon(cupon, 25000, "2026-12-13").descuento).toBe(2500);
    expect(aplicarCupon({ ...cupon, kind: "monto", value: 50000 }, 25000, "2026-12-13").descuento).toBe(25000);
  });

  it("respeta vencimiento, usos y mínimo", () => {
    expect(aplicarCupon(cupon, 25000, "2027-01-01").error).toBeDefined();
    expect(aplicarCupon({ ...cupon, uses: 2 }, 25000, "2026-12-13").error).toBeDefined();
    expect(aplicarCupon(cupon, 9999, "2026-12-13").error).toBeDefined();
    expect(aplicarCupon(cupon, 25000, "2026-12-31").error).toBeUndefined();
  });
});
