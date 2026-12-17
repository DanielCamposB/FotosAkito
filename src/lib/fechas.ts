const larga = new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "UTC" });

/** "2026-12-12" → "12 de diciembre de 2026". UTC evita que la fecha se corra un día. */
export const fechaLarga = (fecha: string) => larga.format(new Date(`${fecha}T00:00:00Z`));

/** Fecha de hoy en Chile, AAAA-MM-DD. */
export const hoyChile = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());

/** Datos de la reserva de un ítem de pedido, en una línea. */
export const describirReserva = (o: { fecha?: string; horario?: string; lugar?: string }) =>
  o.fecha ? `${fechaLarga(o.fecha)} · ${o.horario} · ${o.lugar}` : "";

const conHora = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago" });
export const fechaHora = (iso: string) => conHora.format(new Date(iso));
