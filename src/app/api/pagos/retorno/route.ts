import { NextResponse, type NextRequest } from "next/server";
import { leerPedido, liberarReservas, pasarela, registrarResultado } from "@/lib/pedidos/servidor";
import { createAdminClient } from "@/lib/supabase/admin";

// Webpay devuelve al comprador aquí. Puede llegar por GET o POST según el caso.
async function manejar(request: NextRequest, datos: URLSearchParams) {
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, process.env.NEXT_PUBLIC_SITE_URL || request.url), 303);
  const token = datos.get("token_ws");
  const abortado = datos.get("TBK_TOKEN");

  // Anuló la compra, o hubo un error en el formulario de Webpay.
  if (abortado) {
    const { data } = await createAdminClient()
      .from("payments")
      .update({ status: "anulado" })
      .eq("provider_ref", abortado)
      .eq("status", "iniciado")
      .select("order_id")
      .maybeSingle();
    if (data) await liberarReservas(data.order_id);
    const pedido = data ? await leerPedido("id", data.order_id) : null;
    return ir(`/checkout/fallido${pedido ? `?pedido=${pedido.public_token}` : ""}`);
  }
  // Se agotó el tiempo: solo llega el número de orden, que es adivinable, así que no se revela nada.
  if (!token) return ir("/checkout/fallido");

  let resultado;
  try {
    // confirmar solo sirve una vez; si el comprador recarga, se consulta.
    resultado = await pasarela.confirmar(token).catch(() => pasarela.consultar(token));
  } catch {
    return ir("/checkout/pendiente");
  }
  const pedido = await registrarResultado(token, resultado);
  if (!pedido) return ir("/checkout/fallido");
  const pagina = pedido.status === "pendiente_pago" || pedido.status === "cancelado" ? "fallido" : "exito";
  return ir(`/checkout/${pagina}?pedido=${pedido.public_token}`);
}

export const GET = (request: NextRequest) => manejar(request, request.nextUrl.searchParams);

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const datos = new URLSearchParams(request.nextUrl.searchParams);
  form.forEach((v, k) => datos.set(k, String(v)));
  return manejar(request, datos);
}
