import { describe, expect, it } from "vitest";
import { casillas, sumarMeses } from "./calendario";

describe("calendario", () => {
  it("parte en lunes y tiene los días del mes", () => {
    // El 1 de febrero de 2028 es martes; 2028 es bisiesto.
    const c = casillas("2028-02");
    expect(c.slice(0, 2)).toEqual([null, "2028-02-01"]);
    expect(c.at(-1)).toBe("2028-02-29");
  });
  it("cambia de año al sumar meses", () => {
    expect(sumarMeses("2026-12", 1)).toBe("2027-01");
    expect(sumarMeses("2027-01", -1)).toBe("2026-12");
  });
});
