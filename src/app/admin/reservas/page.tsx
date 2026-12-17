import Link from "next/link";
import { z } from "zod";
import { IconCalendarPlus, IconChevronLeft, IconChevronRight, IconLock, IconLockOpen, IconTrash } from "@tabler/icons-react";
import { Calendario } from "@/components/reservas/Calendario";
import { requireAdmin } from "@/lib/auth";
import { nombreMes, sumarMeses } from "@/lib/calendario";
import { fechaLarga, hoyChile } from "@/lib/fechas";
import { leerReservas, type Reserva } from "@/lib/reservas-admin";
import { agregarEvento, bloquearDia, bloquearRango, borrarEvento, desbloquearDia } from "./actions";

type Props = { searchParams: Promise<{ mes?: string; dia?: string; aviso?: string; listos?: string; omitidos?: string }> };
type Evento = { id: string; day: string; title: string; hours: string; place: string; notes: string };

const etiqueta = "flex w-full flex-col gap-2 text-sm font-medium";

function Ficha({ r }: { r: Reserva }) {
  return (
    <li className="border-t border-borde py-3">
      <p className="font-semibold">{fechaLarga(r.dia)} · {r.evento}</p>
      <p className="text-sm">{r.detalle.horario} · {r.detalle.lugar}</p>
      {r.comentarios && <p className="text-sm">{r.comentarios}</p>}
      <p className="text-sm">
        {r.pedido.cliente} · {r.pedido.telefono} · <Link className="underline" href={`/admin/pedidos/${r.pedido.id}`}>Pedido #{r.pedido.number}</Link>
      </p>
      {!r.confirmada && <p className="text-sm text-laboratorio">Esperando el pago (retenida 30 minutos).</p>}
    </li>
  );
}

function FichaPropia({ e, conFecha }: { e: Evento; conFecha?: boolean }) {
  return (
    <li className="flex items-start justify-between gap-3 border-t border-borde py-3">
      <div>
        <p className="font-semibold">{conFecha && `${fechaLarga(e.day)} · `}{e.title}</p>
        {(e.hours || e.place) && <p className="text-sm">{[e.hours, e.place].filter(Boolean).join(" · ")}</p>}
        {e.notes && <p className="text-sm whitespace-pre-line text-plata">{e.notes}</p>}
      </div>
      <form action={borrarEvento}>
        <input type="hidden" name="id" value={e.id} />
        <input type="hidden" name="dia" value={e.day} />
        <button className="boton-icono con-nombre text-laboratorio" data-nombre="Quitar" aria-label={`Quitar ${e.title}`}><IconTrash size={18} /></button>
      </form>
    </li>
  );
}

export default async function Reservas({ searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const q = await searchParams;
  const hoy = hoyChile();
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(q.mes ?? "") ? q.mes! : hoy.slice(0, 7);
  const dia = z.iso.date().safeParse(q.dia).data;
  const siguiente = `${sumarMeses(mes, 1)}-01`;
  const columnas = "id, day, title, hours, place, notes";

  const [delMes, proximas, bloqueos, propiosMes, propios] = await Promise.all([
    leerReservas(supabase, `${mes}-01`, siguiente),
    leerReservas(supabase, hoy, "2100-01-01", 20),
    supabase.from("blocked_dates").select("day, reason").gte("day", `${mes}-01`).lt("day", siguiente),
    supabase.from("extra_events").select(columnas).gte("day", `${mes}-01`).lt("day", siguiente).order("created_at"),
    supabase.from("extra_events").select(columnas).gte("day", hoy).order("day").limit(20),
  ]);
  if (bloqueos.error) throw new Error("No se pudieron leer los días bloqueados.");
  // Si la tabla aún no existe en la base, el resto de la página sigue funcionando.
  const faltaTabla = ["PGRST205", "42P01"].includes(propiosMes.error?.code ?? "");
  if (!faltaTabla && (propiosMes.error || propios.error)) throw new Error("No se pudieron leer tus eventos.");

  const reservados = new Map(delMes.map((r) => [r.dia, r]));
  const bloqueados = new Map(bloqueos.data.map((b) => [b.day as string, b.reason as string]));
  const eventosMes = (propiosMes.data ?? []) as Evento[];
  const eventosDe = (d: string) => eventosMes.filter((e) => e.day === d);
  const elegida = dia ? reservados.get(dia) : undefined;

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Reservas</h1>
      {faltaTabla && (
        <p role="alert" className="tarjeta mb-6 max-w-4xl border border-laboratorio p-4 text-sm">
          Para agregar tus propios eventos falta actualizar la base de datos: ejecuta <code>supabase/migrations/20261214000002_eventos_propios.sql</code> en el editor SQL de Supabase.
        </p>
      )}
      {q.aviso === "rango" && <p role="status" className="mb-4 text-sm">Días bloqueados: {Number(q.listos)}. Sin cambios (con reserva o ya bloqueados): {Number(q.omitidos)}.</p>}
      {q.aviso === "fechas" && <p role="alert" className="mb-4 text-sm text-laboratorio">Revisa las fechas: el final no puede ser anterior al inicio, y son máximo 92 días.</p>}

      <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-2">
        <section className="tarjeta p-5">
          <div className="mb-3 flex items-center justify-between">
            <Link className="boton-icono con-nombre" data-nombre="Mes anterior" aria-label="Mes anterior" href={`?mes=${sumarMeses(mes, -1)}`}><IconChevronLeft size={20} /></Link>
            <h2 className="font-semibold first-letter:uppercase">{nombreMes(mes)}</h2>
            <Link className="boton-icono con-nombre" data-nombre="Mes siguiente" aria-label="Mes siguiente" href={`?mes=${sumarMeses(mes, 1)}`}><IconChevronRight size={20} /></Link>
          </div>
          <Calendario
            mes={mes}
            dia={(d) => {
              const r = reservados.get(d);
              const mios = eventosDe(d).length;
              const bloqueado = bloqueados.has(d);
              const marcas = [r && (r.confirmada ? "Reservado" : "Por pagar"), bloqueado && "Bloqueado", mios > 0 && `${mios} evento(s) tuyo(s)`].filter(Boolean);
              return (
                <Link
                  href={`?mes=${mes}&dia=${d}`} scroll={false} aria-current={d === dia ? "date" : undefined}
                  aria-label={[fechaLarga(d), ...marcas].join(", ")}
                  className={`relative flex aspect-square items-center justify-center rounded-xl border font-mono text-sm transition hover:border-ola ${d === dia ? "border-2 border-tinta" : "border-borde"} ${
                    r?.confirmada ? "bg-tinta text-fibra" : bloqueado ? "bg-borde line-through" : r ? "border-dashed border-laboratorio bg-fibra" : "bg-fibra"
                  }`}
                >
                  {Number(d.slice(8))}
                  {mios > 0 && <span aria-hidden="true" className="absolute bottom-1 size-2 rounded-full bg-coral" />}
                </Link>
              );
            }}
          />
          <p className="mt-3 text-xs text-plata">Relleno fuerte: reservado. Borde coral: esperando pago. Tachado: bloqueado. Punto coral: evento tuyo.</p>
        </section>

        <section className="tarjeta p-5">
          {!dia ? (
            <p className="text-plata">Toca un día del calendario para bloquearlo o anotar un evento tuyo.</p>
          ) : (
            <div className="entrar flex flex-col gap-5" key={dia}>
              <h2 className="titulo text-2xl first-letter:uppercase">{fechaLarga(dia)}</h2>
              {q.aviso === "ocupado" && <p role="alert" className="text-sm text-laboratorio">No se puede bloquear: ese día ya tiene una reserva o un bloqueo.</p>}
              {q.aviso === "evento" && <p role="alert" className="text-sm text-laboratorio">No se pudo agregar el evento. Escribe al menos el nombre.</p>}

              {(elegida || eventosDe(dia).length > 0) && (
                <ul>
                  {elegida && <Ficha r={elegida} />}
                  {eventosDe(dia).map((e) => <FichaPropia key={e.id} e={e} />)}
                </ul>
              )}

              {bloqueados.has(dia) ? (
                <form action={desbloquearDia} className="flex flex-col items-start gap-3">
                  <input type="hidden" name="dia" value={dia} />
                  <p>Bloqueado{bloqueados.get(dia) && `: ${bloqueados.get(dia)}`}</p>
                  <button className="boton inline-flex items-center gap-2"><IconLockOpen size={18} /> Desbloquear</button>
                </form>
              ) : !elegida && (
                <form action={bloquearDia} className="flex flex-col items-start gap-3">
                  <input type="hidden" name="dia" value={dia} />
                  <label className={etiqueta}>
                    Motivo (opcional, solo lo ves tú)
                    <input className="campo" name="motivo" maxLength={200} />
                  </label>
                  <button className="boton-borde inline-flex items-center gap-2"><IconLock size={18} /> Bloquear este día</button>
                </form>
              )}

              {!faltaTabla && (
                <form action={agregarEvento} className="flex flex-col items-start gap-3 border-t border-borde pt-4">
                  <input type="hidden" name="dia" value={dia} />
                  <h3 className="titulo text-xl">{elegida || eventosDe(dia).length > 0 ? "Agregar otro evento" : "Agregar un evento"}</h3>
                  <label className={etiqueta}>Nombre del evento<input className="campo" name="title" maxLength={100} required /></label>
                  <label className={etiqueta}>Horario<input className="campo" name="hours" maxLength={100} /></label>
                  <label className={etiqueta}>Lugar<input className="campo" name="place" maxLength={200} /></label>
                  <label className={etiqueta}>Notas<textarea className="campo" name="notes" rows={2} maxLength={500} /></label>
                  <button className="boton inline-flex items-center gap-2"><IconCalendarPlus size={18} /> Agregar evento</button>
                </form>
              )}
            </div>
          )}
        </section>

        <section className="tarjeta p-5">
          <h2 className="titulo mb-1 text-xl">Bloquear varios días</h2>
          <p className="mb-3 text-sm text-plata">Para vacaciones, viajes u otro motivo. Los clientes no podrán reservarlos.</p>
          <form action={bloquearRango} className="flex flex-col items-start gap-3">
            <div className="grid w-full grid-cols-2 gap-3">
              <label className={etiqueta}>Desde<input className="campo" type="date" name="desde" min={hoy} required /></label>
              <label className={etiqueta}>Hasta<input className="campo" type="date" name="hasta" min={hoy} required /></label>
            </div>
            <label className={etiqueta}>Motivo (opcional)<input className="campo" name="motivo" maxLength={200} /></label>
            <button className="boton inline-flex items-center gap-2"><IconLock size={18} /> Bloquear días</button>
          </form>
        </section>

        <section className="tarjeta p-5">
          <h2 className="titulo mb-2 text-xl">Próximas reservas</h2>
          {proximas.length === 0 ? <p className="text-plata">No hay reservas próximas.</p> : <ul>{proximas.map((r) => <Ficha key={r.id} r={r} />)}</ul>}
          {(propios.data?.length ?? 0) > 0 && (
            <>
              <h2 className="titulo mt-6 mb-2 text-xl">Tus eventos</h2>
              <ul>{(propios.data as Evento[]).map((e) => <FichaPropia key={e.id} e={e} conFecha />)}</ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}
