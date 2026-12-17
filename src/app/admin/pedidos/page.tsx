import Link from "next/link";
import { leerComoAdmin } from "@/lib/auth";
import { formatoCLP } from "@/lib/dinero";
import { fechaHora } from "@/lib/fechas";
import { estados, type Estado } from "@/lib/pedidos/estados";

type Props = { searchParams: Promise<{ estado?: string; q?: string }> };

export default async function Pedidos({ searchParams }: Props) {
  const { estado, q = "" } = await searchParams;
  // Se quitan los caracteres que tienen significado en los filtros de PostgREST.
  const texto = q.replace(/[,()%*\\"]/g, "").trim();

  const { datos: { data, error } } = await leerComoAdmin((supabase) => {
    let consulta = supabase.from("orders").select("id, number, customer_name, status, total, created_at").order("created_at", { ascending: false }).limit(100);
    if (estado && Object.hasOwn(estados, estado)) consulta = consulta.eq("status", estado);
    if (/^\d+$/.test(texto)) consulta = consulta.eq("number", texto);
    else if (texto) consulta = consulta.or(`customer_name.ilike.*${texto}*,email.ilike.*${texto}*`);
    return consulta;
  });
  if (error) throw new Error("No se pudieron leer los pedidos.");

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Pedidos</h1>
      <form className="mb-8 flex max-w-2xl flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Estado
          <select name="estado" defaultValue={estado ?? ""} className="campo">
            <option value="">Todos</option>
            {Object.entries(estados).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium">
          Buscar (número, nombre o correo)
          <input name="q" defaultValue={q} className="campo" />
        </label>
        <button className="boton">Filtrar</button>
      </form>
      {data.length === 0 ? (
        <p className="text-plata">No hay pedidos con ese filtro.</p>
      ) : (
        <ul className="max-w-3xl">
          {data.map((p) => (
            <li key={p.id} className="border-t border-borde">
              <Link href={`/admin/pedidos/${p.id}`} className="flex flex-wrap justify-between gap-2 py-3 hover:underline">
                <span className="font-semibold">#{p.number} · {p.customer_name}</span>
                <span className="font-mono text-xs">{estados[p.status as Estado]} · {formatoCLP(p.total)} · {fechaHora(p.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
