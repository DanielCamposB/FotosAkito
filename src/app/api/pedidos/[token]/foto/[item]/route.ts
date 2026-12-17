import { NextResponse } from "next/server";
import { z } from "zod";
import { enlaceTemporal } from "@/lib/albumes/servidor";
import { vendidos } from "@/lib/pedidos/estados";
import { leerPedido } from "@/lib/pedidos/servidor";
import { createAdminClient } from "@/lib/supabase/admin";

const no = () => new NextResponse("No disponible", { status: 404 });

// Descarga de una foto digital comprada. Sirve aunque el álbum haya vencido.
export async function GET(_request: Request, { params }: { params: Promise<{ token: string; item: string }> }) {
  const p = z.object({ token: z.guid(), item: z.guid() }).safeParse(await params);
  if (!p.success) return no();
  const pedido = await leerPedido("public_token", p.data.token);
  const item = pedido?.order_items.find((i) => i.id === p.data.item);
  if (!pedido || !vendidos.includes(pedido.status) || !item?.options.digital || !item.album_photo_id) return no();

  const { data } = await createAdminClient().from("album_photos").select("name, original_path, standard_path").eq("id", item.album_photo_id).maybeSingle();
  if (!data) return no();
  const [ruta, nombre] = item.options.alta ? [data.original_path, data.name] : [data.standard_path, `${data.name.replace(/\.\w+$/, "")}.jpg`];
  const url = await enlaceTemporal("album-originales", ruta, 60, nombre);
  return url ? NextResponse.redirect(url) : no();
}
