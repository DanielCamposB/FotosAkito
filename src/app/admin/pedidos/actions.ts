"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { enviarCorreo } from "@/lib/correo/enviar";
import { correoEstado } from "@/lib/correo/plantillas";
import { estados, type Estado } from "@/lib/pedidos/estados";
import { leerPedido, pasarela, registrarResultado } from "@/lib/pedidos/servidor";
import { urlSitio } from "@/lib/sitio";

export async function cambiarEstado(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.guid().parse(form.get("id"));
  const estado = z.enum(Object.keys(estados) as [Estado, ...Estado[]]).parse(form.get("estado"));
  const { data, error } = await supabase.from("orders").update({ status: estado }).eq("id", id).neq("status", estado).select("id");
  if (error) throw new Error("No se pudo cambiar el estado.");
  if (data.length && form.get("avisar") === "on") {
    const pedido = await leerPedido("id", id);
    if (pedido) {
      const correo = correoEstado(pedido, `${await urlSitio()}/pedido/${pedido.public_token}`);
      await enviarCorreo(pedido.email, correo.asunto, correo.html);
    }
  }
  revalidatePath("/admin", "layout");
}

/** Pregunta a la pasarela por un pago que quedó sin confirmar. */
export async function verificarPago(form: FormData) {
  await requireAdmin();
  const token = z.string().min(10).max(100).parse(form.get("token"));
  let resultado;
  try {
    resultado = await pasarela.consultar(token);
  } catch {
    // Pagos abandonados o muy antiguos: Webpay ya no responde por ellos.
    return;
  }
  // Un pago sin terminar no es un rechazo: solo se registra si ya fue autorizado.
  if (resultado.aprobado) await registrarResultado(token, resultado);
  revalidatePath("/admin", "layout");
}
