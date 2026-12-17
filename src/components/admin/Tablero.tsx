"use client";

import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { IconCash, IconClock, IconTruckDelivery } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { formatoCLP } from "@/lib/dinero";

export type DatosTablero = {
  ventasMes: number;
  pagadosMes: number;
  porEntregar: number;
  sinPagar: number;
  meses: { mes: string; ventas: number }[];
  top: { nombre: string; cantidad: number }[];
  reservas: { id: string; dia: string; fecha: string; evento: string }[];
};

const caja = "gap-0 p-5 shadow-none";
const vacio = "mt-3 rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground";

export function Tablero({ ventasMes, pagadosMes, porEntregar, sinPagar, meses, top, reservas }: DatosTablero) {
  const cifras = [
    { titulo: "Ventas del mes", valor: formatoCLP(ventasMes), nota: `${pagadosMes} ${pagadosMes === 1 ? "pedido pagado" : "pedidos pagados"}`, Icono: IconCash, href: "/admin/pedidos" },
    { titulo: "Por entregar", valor: String(porEntregar), nota: "Pagados o en producción", Icono: IconTruckDelivery, href: "/admin/pedidos?estado=pagado" },
    { titulo: "Sin pagar", valor: String(sinPagar), nota: "Esperando el pago", Icono: IconClock, href: "/admin/pedidos?estado=pendiente_pago" },
  ];
  const maximo = top[0]?.cantidad ?? 1;
  const hayVentas = meses.some((m) => m.ventas > 0);

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {cifras.map(({ titulo, valor, nota, Icono, href }) => (
          <Link key={titulo} href={href} className="rounded-xl">
            <Card className={`${caja} h-full transition-colors hover:bg-accent`}>
              <p className="flex justify-between gap-3 text-sm text-muted-foreground">{titulo}<Icono size={17} /></p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{valor}</p>
              <p className="text-sm text-muted-foreground">{nota}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className={caja}>
        <h2 className="mb-4 font-semibold">Ventas de los últimos 6 meses</h2>
        {hayVentas ? (
          <ChartContainer config={{ ventas: { label: "Ventas", color: "var(--color-coral)" } }} className="aspect-auto h-60 w-full">
            <BarChart data={meses}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} />
              <YAxis width={80} tickLine={false} axisLine={false} tickFormatter={formatoCLP} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => formatoCLP(Number(v))} />} />
              <Bar dataKey="ventas" fill="var(--color-ventas)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        ) : (
          <>
            <p className="grid h-52 place-items-center border-b text-center text-sm text-muted-foreground">
              Todavía no hay ventas.<br />Aquí aparecerá el gráfico con el primer pedido pagado.
            </p>
            <div className="grid grid-cols-6 pt-2 text-center text-xs text-muted-foreground">
              {meses.map((m) => <span key={m.mes}>{m.mes}</span>)}
            </div>
          </>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={caja}>
          <h2 className="font-semibold">Más vendidos</h2>
          {top.length === 0 && <p className={vacio}>Todavía no hay ventas.</p>}
          {top.map((p) => (
            <div key={p.nombre} className="mt-3">
              <p className="mb-1 flex justify-between gap-3 text-sm"><span>{p.nombre}</span><span className="tabular-nums">{p.cantidad}</span></p>
              <div aria-hidden="true" className="h-1.5 rounded-full bg-muted">
                <div className="h-full rounded-full bg-mar" style={{ width: `${(p.cantidad / maximo) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card>
        <Card className={caja}>
          <h2 className="font-semibold">Próximas reservas</h2>
          {reservas.length === 0 && <p className={vacio}>No hay reservas confirmadas.</p>}
          <ul className="mt-2">
            {reservas.map((r) => (
              <li key={r.id} className="border-t py-2 text-sm">
                <Link className="underline" href={`/admin/reservas?mes=${r.dia.slice(0, 7)}&dia=${r.dia}`}>{r.fecha}</Link> · {r.evento}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
