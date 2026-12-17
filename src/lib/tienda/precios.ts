import { formatoCLP } from "@/lib/dinero";

export type Precio = {
  pricing_mode: "fijo" | "por_unidad" | "cotizar";
  price_clp: number | null;
  min_quantity: number | null;
};

export function describirPrecio(v: Precio) {
  if (v.pricing_mode === "cotizar" || v.price_clp === null) return "A conversar";
  if (v.pricing_mode === "por_unidad") return `${formatoCLP(v.price_clp)} c/u desde ${v.min_quantity}`;
  return formatoCLP(v.price_clp);
}

/** Lo mínimo que se puede pagar por el producto; null si todo es a conversar. */
export function precioDesde(variantes: Precio[]) {
  const totales = variantes.flatMap((v) => {
    if (v.pricing_mode === "cotizar" || v.price_clp === null) return [];
    return [v.pricing_mode === "por_unidad" ? v.price_clp * (v.min_quantity ?? 1) : v.price_clp];
  });
  return totales.length ? Math.min(...totales) : null;
}
