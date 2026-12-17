import "server-only";
import { disponible } from "@/lib/albumes/servidor";
import { createAdminClient } from "@/lib/supabase/admin";
import { hoyChile } from "@/lib/fechas";
import { leerOcupados } from "@/lib/reservas";
import { leerCatalogo } from "@/lib/tienda/leer";
import { aplicarCupon, calcularItem, type Cupon, type InfoVariante, type Item } from "./calculo";
import type { Linea } from "./tipos";

export type Opciones = { codigo?: string; entrega?: "retiro" | "envio"; zonaId?: string };
export type Cotizacion = {
  items: Item[];
  subtotal: number;
  descuento: number;
  envio: number;
  total: number;
  cupon?: string;
  errorCupon?: string;
  zona?: { id: string; comuna: string; cost: number };
  /** No hay nada físico que entregar. */
  sinEntrega: boolean;
};

async function catalogoPorVariante() {
  const catalogo = await leerCatalogo();
  return new Map<string, InfoVariante>(
    catalogo.flatMap((p) =>
      p.variantes.map((v) => [
        v.id,
        {
          id: v.id,
          producto: p.name,
          variante: v.name,
          slug: p.slug,
          foto: p.fotos[0]?.src,
          kind: p.categoria.kind,
          modo: v.pricing_mode,
          precio: v.price_clp,
          minimo: v.min_quantity,
          tallas: p.tallas,
          colores: p.colores,
          admiteArchivos: p.allows_design,
          altaResolucion: v.full_resolution,
        },
      ]),
    ),
  );
}

/** Marca las fechas pasadas, tomadas o repetidas dentro del mismo carrito. */
async function revisarFechas(items: Item[]) {
  const conFecha = items.filter((i) => i.linea.reserva && !i.error);
  if (!conFecha.length) return;
  const fechas = conFecha.map((i) => i.linea.reserva!.fecha).sort();
  const tomadas = new Set(await leerOcupados(fechas[0], fechas.at(-1)!));
  const hoy = hoyChile();
  for (const item of conFecha) {
    const { fecha } = item.linea.reserva!;
    if (fecha <= hoy || tomadas.has(fecha)) {
      item.error = "Esa fecha no está disponible. Si recién intentaste pagar, espera 30 minutos o escríbenos.";
    }
    tomadas.add(fecha);
  }
}

/** Las fotos de álbum deben existir y su álbum seguir vigente. */
async function revisarFotos(items: Item[]) {
  const conFoto = items.filter((i) => i.linea.fotoId && !i.error);
  if (!conFoto.length) return;
  const { data, error } = await createAdminClient()
    .from("album_photos")
    .select("id, name, albums!inner(is_active, expires_at)")
    .in("id", conFoto.map((i) => i.linea.fotoId!));
  if (error) throw new Error("No se pudieron leer las fotos.");
  const fotos = new Map(
    (data as unknown as { id: string; name: string; albums: { is_active: boolean; expires_at: string | null } }[])
      .filter((f) => disponible(f.albums))
      .map((f) => [f.id, f.name]),
  );
  for (const item of conFoto) {
    item.foto = fotos.get(item.linea.fotoId!);
    if (!item.foto) item.error = "Esa foto ya no está disponible.";
  }
}

/** Única fuente de verdad de los precios del carrito y del pedido. */
export async function cotizar(lineas: Linea[], { codigo, entrega, zonaId }: Opciones): Promise<Cotizacion> {
  const db = createAdminClient();
  const code = codigo?.trim() ? codigo.trim().toUpperCase().slice(0, 30) : undefined;

  // Lo que no depende de otra consulta se lee al mismo tiempo.
  const [infos, zonaElegida, cuponLeido] = await Promise.all([
    catalogoPorVariante(),
    entrega === "envio" && zonaId
      ? db.from("shipping_zones").select("id, comuna, cost").eq("id", zonaId).eq("is_active", true).maybeSingle().then((r) => r.data ?? undefined)
      : undefined,
    code ? db.from("coupons").select("*").eq("code", code).maybeSingle().then((r) => (r.data as Cupon | null) ?? undefined) : undefined,
  ]);
  const items = lineas.map((l) => calcularItem(l, infos.get(l.variantId)));
  await Promise.all([revisarFechas(items), revisarFotos(items)]);
  const sinEntrega = items.length > 0 && items.every((i) => i.linea.reserva || i.info?.kind === "digital");
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const zona: Cotizacion["zona"] = sinEntrega ? undefined : zonaElegida;

  let descuento = 0;
  let cupon: string | undefined;
  let errorCupon: string | undefined;
  if (code) {
    const r = aplicarCupon(cuponLeido, subtotal, hoyChile());
    descuento = r.descuento;
    errorCupon = r.error;
    if (!r.error) cupon = code;
  }

  const envio = zona?.cost ?? 0;
  return { items, subtotal, descuento, envio, total: subtotal - descuento + envio, cupon, errorCupon, zona, sinEntrega };
}
