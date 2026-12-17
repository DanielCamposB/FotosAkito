import { Tablero } from "@/components/admin/Tablero";
import { leerComoAdmin } from "@/lib/auth";
import { sumarMeses } from "@/lib/calendario";
import { fechaLarga, hoyChile } from "@/lib/fechas";
import { leerReservas } from "@/lib/reservas-admin";
import { vendidos, type Estado } from "@/lib/pedidos/estados";

export default async function Resumen() {
  const { user, datos: [{ data, error }, reservas] } = await leerComoAdmin((supabase) => Promise.all([
    supabase
      .from("orders")
      .select("status, total, created_at, order_items(product_name, quantity)")
      .neq("status", "cancelado"),
    leerReservas(supabase, hoyChile(), "2100-01-01", 20),
  ]));
  if (error) throw new Error("No se pudo calcular el resumen.");

  const proximas = reservas.filter((r) => r.confirmada).slice(0, 5);
  const mes = hoyChile().slice(0, 7);
  const enChile = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit" });
  const ventas = data
    .filter((p) => vendidos.includes(p.status as Estado))
    .map((p) => ({ ...p, mes: enChile.format(new Date(p.created_at)).slice(0, 7) }));
  const total = (m: string) => ventas.filter((p) => p.mes === m).reduce((s, p) => s + p.total, 0);
  const corto = new Intl.DateTimeFormat("es-CL", { month: "short", timeZone: "UTC" });
  const meses = [-5, -4, -3, -2, -1, 0].map((n) => {
    const m = sumarMeses(mes, n);
    return { mes: corto.format(new Date(`${m}-01T00:00:00Z`)), ventas: total(m) };
  });
  const porProducto = new Map<string, number>();
  for (const i of ventas.flatMap((p) => p.order_items)) porProducto.set(i.product_name, (porProducto.get(i.product_name) ?? 0) + i.quantity);

  return (
    <>
      <h1 className="titulo mb-1 text-3xl">Resumen</h1>
      <p className="mb-6 text-plata">Ingresaste como {user.email}.</p>
      <Tablero
        ventasMes={total(mes)}
        pagadosMes={ventas.filter((p) => p.mes === mes).length}
        porEntregar={data.filter((p) => p.status === "pagado" || p.status === "en_produccion").length}
        sinPagar={data.filter((p) => p.status === "pendiente_pago").length}
        meses={meses}
        top={[...porProducto].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nombre, cantidad]) => ({ nombre, cantidad }))}
        reservas={proximas.map((r) => ({ id: r.id, dia: r.dia, fecha: fechaLarga(r.dia), evento: r.evento }))}
      />
    </>
  );
}
