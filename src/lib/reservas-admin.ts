import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Reserva = {
  id: string;
  dia: string;
  confirmada: boolean;
  evento: string;
  detalle: { horario?: string; lugar?: string; fecha?: string };
  comentarios: string;
  pedido: { id: string; number: number; cliente: string; telefono: string };
};

/** Reservas confirmadas o con retención vigente, con la sesión del administrador. */
export async function leerReservas(supabase: SupabaseClient, desde: string, hasta: string, limite = 200): Promise<Reserva[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("id, booking_date, status, order_items!inner(variant_name, options, notes, orders!inner(id, number, customer_name, phone))")
    .gte("booking_date", desde)
    .lte("booking_date", hasta)
    .or(`status.eq.confirmada,and(status.eq.retenida,hold_expires_at.gt.${new Date().toISOString()})`)
    .order("booking_date")
    .limit(limite);
  if (error) throw new Error("No se pudieron leer las reservas.");

  type Fila = {
    id: string;
    booking_date: string;
    status: string;
    order_items: { variant_name: string; options: Reserva["detalle"]; notes: string; orders: { id: string; number: number; customer_name: string; phone: string } };
  };
  return (data as unknown as Fila[]).map((f) => ({
    id: f.id,
    dia: f.booking_date,
    confirmada: f.status === "confirmada",
    evento: f.order_items.variant_name,
    detalle: f.order_items.options,
    comentarios: f.order_items.notes,
    pedido: {
      id: f.order_items.orders.id,
      number: f.order_items.orders.number,
      cliente: f.order_items.orders.customer_name,
      telefono: f.order_items.orders.phone,
    },
  }));
}
