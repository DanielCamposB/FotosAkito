import { describe, expect, it } from "vitest";
import { colecciones } from "@/lib/contenido/colecciones";
import { describirPrecio, precioDesde, type Precio } from "./precios";

const fijo: Precio = { pricing_mode: "fijo", price_clp: 3500, min_quantity: null };
const porUnidad: Precio = { pricing_mode: "por_unidad", price_clp: 2000, min_quantity: 31 };
const cotizar: Precio = { pricing_mode: "cotizar", price_clp: null, min_quantity: 101 };

describe("precios", () => {
  it("describe cada forma de cobro", () => {
    expect(describirPrecio(fijo)).toBe("$3.500");
    expect(describirPrecio(porUnidad)).toBe("$2.000 c/u desde 31");
    expect(describirPrecio(cotizar)).toBe("A conversar");
  });

  it("'desde' usa el total mínimo a pagar, no el precio unitario", () => {
    expect(precioDesde([porUnidad, fijo])).toBe(3500);
    expect(precioDesde([porUnidad])).toBe(62000);
    expect(precioDesde([cotizar])).toBeNull();
  });
});

describe("variante en el panel", () => {
  const base = { name: "Pack", pricing_mode: "fijo", price_clp: "$25.000", quantity: "10", min_quantity: "", photos_included: "", is_test_price: "", full_resolution: "" };
  const { schema } = colecciones.variantes;

  it("acepta el precio escrito con puntos", () => {
    expect(schema.parse(base)).toMatchObject({ price_clp: 25000, quantity: 10, min_quantity: null });
  });

  it("exige precio, o cantidad mínima, según la forma de cobro", () => {
    expect(schema.safeParse({ ...base, price_clp: "" }).success).toBe(false);
    expect(schema.safeParse({ ...base, pricing_mode: "por_unidad" }).success).toBe(false);
    expect(schema.parse({ ...base, pricing_mode: "cotizar" })).toMatchObject({ price_clp: null });
  });
});

describe("identificadores del seed", () => {
  it("el panel acepta los ids cargados por el seed, que no son UUID versión 4", () => {
    const r = colecciones.productos.schema.safeParse({
      name: "X",
      category_id: "60000000-0000-0000-0000-000000000003",
      description: "",
      allows_design: "",
      tallas: "S, M, S",
      colores: "",
    });
    expect(r.data?.options.tallas).toEqual(["S", "M"]);
  });
});
