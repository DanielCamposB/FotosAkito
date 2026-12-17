import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Resultado } from "@/components/carrito/Resultado";
import { PagarAhora } from "@/components/carrito/Sueltos";
import { Totales } from "@/components/carrito/Totales";
import { formatoCLP } from "@/lib/dinero";
import { describirReserva, fechaHora } from "@/lib/fechas";
import { estados, sinEntrega, vendidos } from "@/lib/pedidos/estados";
import { leerPedido } from "@/lib/pedidos/servidor";

export const metadata: Metadata = { title: "Mi pedido", robots: { index: false }, referrer: "no-referrer" };

export default async function MiPedido({ params }: { params: Promise<{ token: string }> }) {
  const token = z.guid().safeParse((await params).token);
  const pedido = token.success ? await leerPedido("public_token", token.data) : null;
  if (!pedido) notFound();
  return (
    <Resultado titulo={`Pedido #${pedido.number}`}>
      <p className="font-semibold">{estados[pedido.status]}</p>
      <p className="font-mono text-xs text-plata">{fechaHora(pedido.created_at)}</p>
      <ul className="w-full max-w-xl">
        {pedido.order_items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3 border-t border-borde py-3">
            <span>
              {i.quantity} × {i.product_name} <span className="text-plata">({i.variant_name})</span>
              {i.options.fecha && <span className="block text-sm">{describirReserva(i.options)}</span>}
              {i.options.foto && <span className="block font-mono text-xs">{i.options.foto}</span>}
              {i.options.digital && i.album_photo_id && vendidos.includes(pedido.status) && (
                <a className="block text-sm font-semibold underline" href={`/api/pedidos/${pedido.public_token}/foto/${i.id}`}>Descargar foto</a>
              )}
            </span>
            <span className="font-mono text-sm">{formatoCLP(i.unit_price * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="w-full max-w-xl">
        <Totales subtotal={pedido.subtotal} descuento={pedido.discount} envio={pedido.shipping} total={pedido.total} conEnvio={pedido.delivery === "envio"} />
      </div>
      {!sinEntrega(pedido) && <p className="text-plata">{pedido.delivery === "retiro" ? "Retiro en el local" : `Envío a ${pedido.address}, ${pedido.comuna}`}</p>}
      {pedido.status === "pendiente_pago" && <PagarAhora token={pedido.public_token} />}
    </Resultado>
  );
}
