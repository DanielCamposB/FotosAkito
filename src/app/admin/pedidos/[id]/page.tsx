import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Totales } from "@/components/carrito/Totales";
import { leerComoAdmin } from "@/lib/auth";
import { formatoCLP } from "@/lib/dinero";
import { describirReserva, fechaHora } from "@/lib/fechas";
import { estados, sinEntrega, vendidos, type Estado, type Pedido } from "@/lib/pedidos/estados";
import { cambiarEstado, verificarPago } from "../actions";

export default async function DetallePedido({ params }: { params: Promise<{ id: string }> }) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { supabase, datos: { data } } = await leerComoAdmin((s) => s
    .from("orders")
    .select("*, order_items(*, bookings(status)), order_status_history(*), payments(*)")
    .eq("id", id.data)
    .maybeSingle());
  if (!data) notFound();
  // Un pedido pagado cuya fecha tomó otra persona mientras vencía la retención.
  const sinFecha = vendidos.includes(data.status) && (data.order_items as { options: { fecha?: string }; bookings: unknown }[])
    .some((i) => i.options.fecha && [i.bookings].flat().every((b) => (b as { status?: string } | null)?.status !== "confirmada"));
  const pedido = data as Pedido & {
    order_status_history: { id: number; status: Estado; changed_at: string }[];
    payments: { id: string; provider_ref: string; buy_order: string; status: string; amount: number; created_at: string }[];
  };

  // Enlaces temporales (1 hora) a los archivos privados del cliente y a los originales de las fotos de álbum pedidas, para imprimirlas.
  const rutas = pedido.order_items.flatMap((i) => i.files.map((f) => f.ruta));
  const fotoIds = pedido.order_items.flatMap((i) => i.album_photo_id ?? []);
  const [firmados, fotos] = await Promise.all([
    rutas.length ? supabase.storage.from("disenos").createSignedUrls(rutas, 3600).then((r) => r.data ?? []) : [],
    fotoIds.length ? supabase.from("album_photos").select("id, original_path").in("id", fotoIds).then((r) => r.data ?? []) : [],
  ]);
  const enlace = new Map(firmados.map((f) => [f.path, f.signedUrl]));

  const firmasOriginales = fotos.length
    ? (await supabase.storage.from("album-originales").createSignedUrls(fotos.map((f) => f.original_path), 3600, { download: true })).data ?? []
    : [];
  const porRuta = new Map(firmasOriginales.map((f) => [f.path, f.signedUrl]));
  const originales = new Map<string, string>();
  for (const f of fotos) {
    const url = porRuta.get(f.original_path);
    if (url) originales.set(f.id, url);
  }

  return (
    <>
      <Link href="/admin/pedidos" className="text-sm underline">Volver a Pedidos</Link>
      <h1 className="titulo mt-4 mb-1 text-3xl">Pedido #{pedido.number}</h1>
      <p className="mb-6 font-mono text-xs text-plata">{fechaHora(pedido.created_at)}</p>

      {sinFecha && (
        <p role="alert" className="mb-4 max-w-2xl border border-laboratorio p-3 text-sm text-laboratorio">
          Este pedido está pagado, pero su fecha quedó tomada o bloqueada. Contacta al cliente para cambiarla o devolver el dinero.
        </p>
      )}

      <form action={cambiarEstado} className="mb-8 flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={pedido.id} />
        <label className="flex flex-col gap-1 text-sm font-medium">
          Estado
          <select key={pedido.status} name="estado" defaultValue={pedido.status} className="campo">
            {Object.entries(estados).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-3 text-sm">
          <input type="checkbox" name="avisar" defaultChecked className="size-4 accent-tinta" /> Avisar al cliente por correo
        </label>
        <button className="boton">Cambiar estado</button>
      </form>

      <div className="max-w-2xl">
        <h2 className="titulo mb-2 text-xl">Cliente</h2>
        <p>{pedido.customer_name}</p>
        <p><a className="underline" href={`mailto:${pedido.email}`}>{pedido.email}</a> · {pedido.phone}</p>
        {!sinEntrega(pedido) && <p className="text-plata">{pedido.delivery === "retiro" ? "Retira en el local" : `Envío a ${pedido.address}, ${pedido.comuna}`}</p>}
        {pedido.notes && <p className="mt-2 whitespace-pre-line">{pedido.notes}</p>}

        <h2 className="titulo mt-8 mb-2 text-xl">Productos</h2>
        <ul>
          {pedido.order_items.map((i) => (
            <li key={i.id} className="border-t border-borde py-3">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{i.quantity} × {i.product_name} ({i.variant_name})</span>
                <span className="font-mono text-sm">{formatoCLP(i.unit_price * i.quantity)}</span>
              </div>
              {(i.options.talla || i.options.color) && <p className="text-sm">{[i.options.talla && `Talla ${i.options.talla}`, i.options.color].filter(Boolean).join(" · ")}</p>}
              {i.options.fecha && <p className="text-sm font-semibold">{describirReserva(i.options)}</p>}
              {i.options.foto && (
                <p className="text-sm">
                  Foto {i.options.foto}{" "}
                  {i.album_photo_id && originales.has(i.album_photo_id) && <a className="underline" href={originales.get(i.album_photo_id)}>Bajar original</a>}
                </p>
              )}
              {i.notes && <p className="text-sm">{i.notes}</p>}
              <ul className="text-sm">
                {i.files.map((f) => (
                  <li key={f.ruta}>
                    {enlace.get(f.ruta) ? <a className="underline" href={enlace.get(f.ruta)!} target="_blank" rel="noopener noreferrer">{f.nombre}</a> : `${f.nombre} (no disponible)`}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <Totales subtotal={pedido.subtotal} descuento={pedido.discount} envio={pedido.shipping} total={pedido.total} conEnvio={pedido.delivery === "envio"} />
        {pedido.coupon_code && <p className="font-mono text-xs text-plata">Cupón {pedido.coupon_code}</p>}

        <h2 className="titulo mt-8 mb-2 text-xl">Pagos</h2>
        <ul>
          {pedido.payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 border-t border-borde py-2 font-mono text-xs">
              <span>{p.buy_order} · {p.status} · {formatoCLP(p.amount)} · {fechaHora(p.created_at)}</span>
              {p.status !== "autorizado" && (
                <form action={verificarPago}>
                  <input type="hidden" name="token" value={p.provider_ref} />
                  <button className="boton-borde boton-chico">Verificar en Webpay</button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {pedido.payments.filter((p) => p.status === "autorizado").length > 1 && (
          <p role="alert" className="mt-2 text-sm text-laboratorio">Hay más de un pago autorizado: devuelve el duplicado desde el portal de Transbank.</p>
        )}

        <h2 className="titulo mt-8 mb-2 text-xl">Historial</h2>
        <ul className="font-mono text-xs">
          {[...pedido.order_status_history].sort((a, b) => a.id - b.id).map((h) => (
            <li key={h.id} className="py-1">{fechaHora(h.changed_at)} · {estados[h.status]}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
