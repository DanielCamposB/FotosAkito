// Cálculo puro: el servidor lo usa con precios de la base, nunca con los que envía el navegador.
import type { Linea } from "./tipos";

export type InfoVariante = {
  id: string;
  producto: string;
  variante: string;
  slug: string;
  foto?: string;
  kind: "digital" | "impresion" | "pack" | "evento";
  modo: "fijo" | "por_unidad" | "cotizar";
  precio: number | null;
  minimo: number | null;
  tallas: string[];
  colores: string[];
  admiteArchivos: boolean;
  altaResolucion: boolean;
};

export type Cupon = {
  code: string;
  kind: "porcentaje" | "monto";
  value: number;
  min_total: number;
  max_uses: number | null;
  uses: number;
  ends_at: string | null;
  is_active: boolean;
};

/** Se paga en línea todo lo que tiene precio; las digitales solo desde un álbum. */
export const sePuedeComprar = (v: { modo: string; precio: number | null }) => v.modo !== "cotizar" && v.precio !== null;

export type Item = { linea: Linea; info?: InfoVariante; foto?: string; unitario: number; total: number; error?: string };

export function calcularItem(linea: Linea, info?: InfoVariante): Item {
  const fallo = (error: string): Item => ({ linea, info, unitario: 0, total: 0, error });
  if (!info || !sePuedeComprar(info)) return fallo("Este producto ya no está disponible.");
  if (info.kind === "evento" && (!linea.reserva || linea.cantidad !== 1)) return fallo("Vuelve a elegir la fecha en Reservar.");
  if (info.kind !== "evento" && linea.reserva) return fallo("Este producto ya no está disponible.");
  if (info.kind === "digital" && (!linea.fotoId || linea.cantidad !== 1)) return fallo("Elige las fotos desde tu álbum.");
  if (info.kind !== "digital" && info.kind !== "impresion" && linea.fotoId) return fallo("Este producto ya no está disponible.");
  if (info.modo === "por_unidad" && linea.cantidad < (info.minimo ?? 1)) return fallo(`El mínimo es ${info.minimo} unidades.`);
  if (info.tallas.length && !info.tallas.includes(linea.talla)) return fallo("Elige la talla de nuevo.");
  if (info.colores.length && !info.colores.includes(linea.color)) return fallo("Elige el color de nuevo.");
  return { linea, info, unitario: info.precio!, total: info.precio! * linea.cantidad };
}

/** `hoy` en formato AAAA-MM-DD, zona de Chile. */
export function aplicarCupon(cupon: Cupon | undefined, subtotal: number, hoy: string) {
  const no = (error: string) => ({ descuento: 0, error });
  if (!cupon || !cupon.is_active) return no("Ese cupón no existe.");
  if (cupon.ends_at && cupon.ends_at < hoy) return no("Ese cupón venció.");
  if (cupon.max_uses !== null && cupon.uses >= cupon.max_uses) return no("Ese cupón ya no tiene usos disponibles.");
  if (subtotal < cupon.min_total) return no(`El cupón requiere una compra mínima de $${cupon.min_total.toLocaleString("es-CL")}.`);
  const bruto = cupon.kind === "porcentaje" ? Math.round((subtotal * cupon.value) / 100) : cupon.value;
  return { descuento: Math.min(bruto, subtotal), error: undefined };
}
