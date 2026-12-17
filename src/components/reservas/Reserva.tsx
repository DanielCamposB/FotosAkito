"use client";

import { useState } from "react";
import { abrirCarrito, agregarLinea } from "@/lib/carrito/store";
import { nombreMes, sumarMeses } from "@/lib/calendario";
import { fechaLarga } from "@/lib/fechas";
import { describirPrecio, type Precio } from "@/lib/tienda/precios";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { Calendario } from "./Calendario";

export type TipoEvento = Precio & { id: string; name: string; photos_included: number | null; is_test_price: boolean };

type Props = { tipos: TipoEvento[]; inicial?: string; hoy: string; hasta: string; ocupados: string[]; whatsapp?: string };

export function Reserva({ tipos, inicial, hoy, hasta, ocupados, whatsapp }: Props) {
  const [tipoId, setTipoId] = useState(tipos.some((t) => t.id === inicial) ? inicial : tipos[0]?.id);
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const [fecha, setFecha] = useState("");
  const [lugar, setLugar] = useState("");
  const [horario, setHorario] = useState("");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState("");
  const tipo = tipos.find((t) => t.id === tipoId);
  if (!tipo) return <p className="text-plata">Todavía no hay tipos de evento publicados.</p>;
  const cotizar = tipo.pricing_mode === "cotizar";
  const tomados = new Set(ocupados);

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!fecha) return setError("Elige una fecha en el calendario.");
    if (lugar.trim().length < 3 || !horario.trim()) return setError("Escribe el lugar y el horario.");
    agregarLinea({
      variantId: tipo!.id, cantidad: 1, talla: "", color: "", notas: notas.trim(), archivos: [],
      reserva: { fecha, lugar: lugar.trim(), horario: horario.trim() },
    });
    setError("");
    abrirCarrito();
  }

  const flecha = "boton-borde boton-chico";

  return (
    <form onSubmit={agregar} className="grid gap-8 md:grid-cols-2">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Tipo de evento (precio por día)</legend>
        {tipos.map((t) => (
          <label key={t.id} className="flex cursor-pointer flex-wrap items-baseline gap-x-3 border-t border-borde py-3 has-checked:border-tinta">
            <input type="radio" name="tipo" className="accent-tinta" checked={t.id === tipoId} onChange={() => setTipoId(t.id)} />
            <span className="flex-1 font-semibold">
              {t.name}
              {t.photos_included && <span className="block text-xs font-normal text-plata">Incluye álbum digital de {t.photos_included} fotos</span>}
            </span>
            <span className="font-mono text-sm">{describirPrecio(t)}</span>
            {t.is_test_price && <span className="w-full text-right font-mono text-xs text-laboratorio">Precio de prueba</span>}
          </label>
        ))}
      </fieldset>

      {cotizar ? (
        <div>
          <p className="mb-4 text-plata">Este evento se cotiza según lo que necesites.</p>
          <a className="boton" href={enlaceWhatsapp(whatsapp, "Hola, quiero cotizar la cobertura fotográfica de un evento.")}>Cotizar por WhatsApp</a>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <button type="button" className={flecha} disabled={mes <= hoy.slice(0, 7)} onClick={() => setMes(sumarMeses(mes, -1))} aria-label="Mes anterior">←</button>
              <p className="font-semibold first-letter:uppercase" role="status">{nombreMes(mes)}</p>
              <button type="button" className={flecha} disabled={mes >= hasta.slice(0, 7)} onClick={() => setMes(sumarMeses(mes, 1))} aria-label="Mes siguiente">→</button>
            </div>
            <Calendario
              mes={mes}
              dia={(d) => {
                const libre = d > hoy && !tomados.has(d);
                return (
                  <button
                    type="button" disabled={!libre} aria-pressed={d === fecha}
                    aria-label={`${fechaLarga(d)}${libre ? "" : ", no disponible"}`}
                    onClick={() => setFecha(d)}
                    className={`aspect-square w-full cursor-pointer rounded-full font-mono transition-transform enabled:hover:scale-110 text-sm disabled:cursor-default disabled:line-through disabled:opacity-30 ${
                      d === fecha ? "bg-coral text-white" : "border border-borde bg-papel"
                    }`}
                  >
                    {Number(d.slice(8))}
                  </button>
                );
              }}
            />
          </div>
          <p className="text-sm">{fecha ? `Fecha elegida: ${fechaLarga(fecha)}` : "Elige un día disponible."}</p>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Lugar del evento
            <input className="campo" maxLength={200} value={lugar} onChange={(e) => setLugar(e.target.value)} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Horario (por ejemplo, 17:00 a 23:00)
            <input className="campo" maxLength={100} value={horario} onChange={(e) => setHorario(e.target.value)} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Comentarios (opcional)
            <textarea className="campo" rows={3} maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-laboratorio">{error}</p>}
          <button className="boton self-start">Agregar al carrito</button>
          <p className="text-sm text-plata">La fecha queda reservada cuando el pago se confirma.</p>
        </div>
      )}
    </form>
  );
}
