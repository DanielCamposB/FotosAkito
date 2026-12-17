import "server-only";
import { correoAviso, correoConfirmacion } from "@/lib/correo/plantillas";
import { enviarCorreo } from "@/lib/correo/enviar";
import { webpay } from "@/lib/pagos/webpay";
import type { Pasarela, ResultadoPago } from "@/lib/pagos/tipos";
import { urlSitio } from "@/lib/sitio";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Pedido } from "./estados";

export const pasarela: Pasarela = webpay;

export async function leerPedido(columna: "id" | "public_token", valor: string) {
  const { data } = await createAdminClient().from("orders").select("*, order_items(*)").eq(columna, valor).maybeSingle();
  return data as Pedido | null;
}

export class FechaOcupada extends Error {
  constructor() {
    super("La fecha de tu reserva ya no está disponible. Haz el pedido de nuevo con otra fecha.");
  }
}

export async function liberarReservas(pedidoId: string) {
  await createAdminClient().rpc("liberar_reservas", { p_pedido: pedidoId });
}

/** Abre un pago en la pasarela para un pedido pendiente. */
export async function iniciarPago(pedido: { id: string; number: number; total: number }) {
  const db = createAdminClient();
  const [{ data: libre }, { count }] = await Promise.all([
    db.rpc("renovar_reservas", { p_pedido: pedido.id }),
    db.from("payments").select("id", { count: "exact", head: true }).eq("order_id", pedido.id),
  ]);
  if (!libre) throw new FechaOcupada();
  const ordenCompra = `FA-${pedido.number}${count ? `-${count + 1}` : ""}`;
  const { token, url } = await pasarela.crear({
    ordenCompra,
    sesion: pedido.id,
    monto: pedido.total,
    retorno: `${await urlSitio()}/api/pagos/retorno`,
  });
  const { error } = await db.from("payments").insert({
    order_id: pedido.id,
    provider: pasarela.nombre,
    provider_ref: token,
    buy_order: ordenCompra,
    amount: pedido.total,
  });
  if (error) throw new Error("No se pudo registrar el pago.");
  return { token, url };
}

/** Guarda el resultado de un pago (una sola vez) y avisa por correo si quedó pagado. */
export async function registrarResultado(token: string, r: ResultadoPago) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("confirmar_pago", {
    p_ref: token,
    p_aprobado: r.aprobado,
    p_monto: r.monto,
    p_respuesta: r.detalle,
  });
  if (error) throw new Error("No se pudo registrar el resultado del pago.");
  const fila = (data as { pedido: string; recien_pagado: boolean }[])[0];
  if (!fila) return null;
  const pedido = await leerPedido("id", fila.pedido);
  if (pedido && !r.aprobado && pedido.status === "pendiente_pago") await liberarReservas(pedido.id);
  if (pedido && fila.recien_pagado) await avisarPago(pedido);
  return pedido;
}

async function avisarPago(pedido: Pedido) {
  const sitio = await urlSitio();
  const cliente = correoConfirmacion(pedido, `${sitio}/pedido/${pedido.public_token}`);

  // El correo al cliente y el aviso al fotógrafo salen al mismo tiempo.
  const avisarFotografo = async () => {
    let destino = process.env.ADMIN_NOTIFY_EMAIL;
    if (!destino) {
      const { data } = await createAdminClient().from("site_settings").select("value").eq("key", "contacto").maybeSingle();
      destino = data?.value?.email;
    }
    if (destino) {
      const aviso = correoAviso(pedido, `${sitio}/admin/pedidos/${pedido.id}`);
      await enviarCorreo(destino, aviso.asunto, aviso.html);
    }
  };
  await Promise.all([enviarCorreo(pedido.email, cliente.asunto, cliente.html), avisarFotografo()]);
}
