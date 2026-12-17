"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { FechaOcupada, iniciarPago, leerPedido } from "@/lib/pedidos/servidor";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cotizar, type Opciones } from "./servidor";
import { lineasSchema, type Linea } from "./tipos";

const opcionesSchema = z.object({
  codigo: z.string().max(30).optional(),
  entrega: z.enum(["retiro", "envio"]).optional(),
  zonaId: z.union([z.literal(""), z.guid()]).optional(),
});

export async function cotizarCarrito(lineas: Linea[], opciones: Opciones) {
  return cotizar(lineasSchema.parse(lineas), opcionesSchema.parse(opciones));
}

const tipos = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as const;

/** Límite por dirección IP para acciones abiertas a visitantes. */
async function dentroDelLimite(accion: string, maximo: number, minutos: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const { data } = await createAdminClient().rpc("permitir", { p_key: `${accion}:${ip}`, p_max: maximo, p_minutos: minutos });
  return Boolean(data);
}

/** Entrega un permiso temporal para subir un archivo directo al almacenamiento privado. */
export async function firmarSubida(tipo: string, tamano: number) {
  const extension = tipos[tipo as keyof typeof tipos];
  if (!extension) return { error: "Usa JPG, PNG, WebP o PDF." };
  if (!(tamano > 0 && tamano <= 10 * 1024 * 1024)) return { error: "Cada archivo puede pesar hasta 10 MB." };

  const db = createAdminClient();
  if (!(await dentroDelLimite("subida", 40, 60))) return { error: "Subiste muchos archivos seguidos. Espera un rato o envíalos por WhatsApp." };

  const ruta = `pedidos/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await db.storage.from("disenos").createSignedUploadUrl(ruta);
  if (error) return { error: "No se pudo preparar la subida." };
  return { ruta, token: data.token };
}

export async function guardarCarrito(lineas: Linea[]) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return;
  await supabase.from("carts").upsert({ user_id: data.claims.sub, items: lineasSchema.parse(lineas), updated_at: new Date().toISOString() });
}

export async function leerCarritoGuardado(): Promise<Linea[]> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return [];
  const { data } = await supabase.from("carts").select("items").eq("user_id", auth.claims.sub).maybeSingle();
  return lineasSchema.safeParse(data?.items).data ?? [];
}

const pedidoSchema = z
  .object({
    nombre: z.string().trim().min(3, "Escribe tu nombre").max(100),
    email: z.string().trim().pipe(z.email("Correo no válido")),
    telefono: z
      .string()
      .transform((v) => v.replace(/[\s()-]/g, ""))
      .pipe(z.string().regex(/^\+?\d{8,15}$/, "Teléfono no válido")),
    entrega: z.enum(["retiro", "envio"]),
    zonaId: z.union([z.literal(""), z.guid()]),
    direccion: z.string().trim().max(200),
    notas: z.string().trim().max(1000),
    codigo: z.string().max(30),
    totalVisto: z.number(),
  })
  .superRefine((v, ctx) => {
    if (v.entrega !== "envio") return;
    if (!v.zonaId) ctx.addIssue({ code: "custom", path: ["zonaId"], message: "Elige tu comuna" });
    if (v.direccion.length < 5) ctx.addIssue({ code: "custom", path: ["direccion"], message: "Escribe la dirección" });
  });

export type DatosPedido = z.input<typeof pedidoSchema>;
type Respuesta = { error: string; errores?: Record<string, string> } | { url: string; token: string };

export async function crearPedido(lineas: Linea[], datos: DatosPedido): Promise<Respuesta> {
  const parsedLineas = lineasSchema.safeParse(lineas);
  if (!parsedLineas.success || parsedLineas.data.length === 0) return { error: "Tu carrito está vacío o tiene datos no válidos." };
  const parsed = pedidoSchema.safeParse(datos);
  if (!parsed.success) {
    return { error: "Revisa tus datos.", errores: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const d = parsed.data;

  const conReserva = parsedLineas.data.some((l) => l.reserva);
  if (conReserva && !(await dentroDelLimite("reserva", 6, 60))) return { error: "Demasiados intentos. Espera un rato o escríbenos." };

  const c = await cotizar(parsedLineas.data, { codigo: d.codigo, entrega: d.entrega, zonaId: d.zonaId });
  if (c.sinEntrega) d.entrega = "retiro";
  if (c.items.some((i) => i.error)) return { error: "Hay productos que revisar en tu carrito." };
  if (d.entrega === "envio" && !c.zona) return { error: "Esa comuna ya no está disponible. Elige otra." };
  if (c.errorCupon) return { error: c.errorCupon };
  if (c.total <= 0) return { error: "El total debe ser mayor que cero. Escríbenos por WhatsApp." };
  if (c.total !== d.totalVisto) return { error: "Los precios cambiaron. Revisa el resumen y vuelve a pagar." };

  const sesion = await createClient();
  const { data: auth } = await sesion.auth.getClaims();
  const db = createAdminClient();
  const { data: pedido, error } = await db
    .from("orders")
    .insert({
      user_id: auth?.claims.sub ?? null,
      customer_name: d.nombre,
      email: d.email,
      phone: d.telefono,
      delivery: d.entrega,
      address: d.entrega === "envio" ? d.direccion : "",
      comuna: c.zona?.comuna ?? "",
      notes: d.notas,
      subtotal: c.subtotal,
      shipping: c.envio,
      discount: c.descuento,
      total: c.total,
      coupon_code: c.cupon ?? null,
    })
    .select("id, number, total")
    .single();
  if (error) return { error: "No se pudo crear el pedido. Inténtalo de nuevo." };

  const { data: detalle, error: errorItems } = await db.from("order_items").insert(
    c.items.map((item) => {
      const { linea, info, unitario } = item;
      return {
      order_id: pedido.id,
      variant_id: linea.variantId,
      product_name: info!.producto,
      variant_name: info!.variante,
      unit_price: unitario,
      quantity: linea.cantidad,
      album_photo_id: linea.fotoId ?? null,
      options: {
        ...(linea.talla && { talla: linea.talla }),
        ...(linea.color && { color: linea.color }),
        ...linea.reserva,
        ...(item.foto && { foto: item.foto }),
        ...(info!.kind === "digital" && { digital: true, alta: info!.altaResolucion }),
      },
      notes: linea.notas,
      files: info!.admiteArchivos ? linea.archivos : [],
      };
    }),
  ).select("id, options");
  if (errorItems) {
    await db.from("orders").delete().eq("id", pedido.id);
    return { error: "No se pudo crear el pedido. Inténtalo de nuevo." };
  }

  // La base impide dos reservas el mismo día, aunque dos personas paguen a la vez.
  for (const item of detalle) {
    if (!item.options.fecha) continue;
    const { error: ocupada } = await db.rpc("retener_fecha", { p_item: item.id, p_fecha: item.options.fecha });
    if (ocupada) {
      await db.from("orders").delete().eq("id", pedido.id);
      return { error: "Esa fecha ya no está disponible. Elige otra." };
    }
  }

  try {
    return await iniciarPago(pedido);
  } catch (e) {
    await db.from("orders").update({ status: "cancelado" }).eq("id", pedido.id);
    if (e instanceof FechaOcupada) return { error: e.message };
    return { error: "No pudimos conectar con el medio de pago. No se te cobró nada; inténtalo de nuevo." };
  }
}

export async function reintentarPago(publicToken: string): Promise<Respuesta> {
  const pedido = await leerPedido("public_token", z.guid().parse(publicToken));
  if (!pedido || pedido.status !== "pendiente_pago") return { error: "Este pedido no está pendiente de pago." };
  if (!(await dentroDelLimite("pago", 10, 10))) return { error: "Demasiados intentos. Espera unos minutos." };
  try {
    return await iniciarPago(pedido);
  } catch (e) {
    if (e instanceof FechaOcupada) return { error: e.message };
    return { error: "No pudimos conectar con el medio de pago. Inténtalo de nuevo." };
  }
}
