"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const volver = (dia: string, aviso?: string) => `/admin/reservas?mes=${dia.slice(0, 7)}&dia=${dia}${aviso ? `&aviso=${aviso}` : ""}`;
const fecha = z.iso.date();
const texto = (max: number) => z.string().trim().max(max);

export async function bloquearDia(form: FormData) {
  const { supabase } = await requireAdmin();
  const dia = fecha.parse(form.get("dia"));
  const motivo = texto(200).parse(form.get("motivo") ?? "");
  const { error } = await supabase.from("blocked_dates").insert({ day: dia, reason: motivo });
  revalidatePath("/admin", "layout");
  redirect(volver(dia, error ? "ocupado" : undefined));
}

/** Bloquea cada día del rango; los que ya tienen reserva o bloqueo quedan como estaban. */
export async function bloquearRango(form: FormData) {
  const { supabase } = await requireAdmin();
  const desde = fecha.safeParse(form.get("desde")).data;
  const hasta = fecha.safeParse(form.get("hasta")).data;
  const motivo = texto(200).parse(form.get("motivo") ?? "");
  if (!desde || !hasta) redirect("/admin/reservas?aviso=fechas");
  const total = (Date.parse(hasta) - Date.parse(desde)) / 86_400_000 + 1;
  if (total < 1 || total > 92) redirect(`${volver(desde, "fechas")}`);

  // Uno por uno pero al mismo tiempo: un día con reserva o ya bloqueado falla solo, sin frenar al resto.
  const dias = Array.from({ length: total }, (_, i) => new Date(Date.parse(desde) + i * 86_400_000).toISOString().slice(0, 10));
  const resultados = await Promise.all(dias.map((day) => supabase.from("blocked_dates").insert({ day, reason: motivo })));
  const listos = resultados.filter((r) => !r.error).length;
  revalidatePath("/admin", "layout");
  redirect(`/admin/reservas?mes=${desde.slice(0, 7)}&aviso=rango&listos=${listos}&omitidos=${total - listos}`);
}

export async function desbloquearDia(form: FormData) {
  const { supabase } = await requireAdmin();
  const dia = fecha.parse(form.get("dia"));
  const { error } = await supabase.from("blocked_dates").delete().eq("day", dia);
  if (error) throw new Error("No se pudo desbloquear el día.");
  revalidatePath("/admin", "layout");
  redirect(volver(dia));
}

export async function agregarEvento(form: FormData) {
  const { supabase } = await requireAdmin();
  const dia = fecha.parse(form.get("dia"));
  const datos = z
    .object({ title: texto(100).min(1), hours: texto(100), place: texto(200), notes: texto(500) })
    .safeParse(Object.fromEntries(["title", "hours", "place", "notes"].map((c) => [c, form.get(c) ?? ""])));
  if (!datos.success) redirect(volver(dia, "evento"));
  const { error } = await supabase.from("extra_events").insert({ day: dia, ...datos.data });
  revalidatePath("/admin", "layout");
  redirect(volver(dia, error ? "evento" : undefined));
}

export async function borrarEvento(form: FormData) {
  const { supabase } = await requireAdmin();
  const dia = fecha.parse(form.get("dia"));
  const id = z.guid().parse(form.get("id"));
  const { error } = await supabase.from("extra_events").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar el evento.");
  revalidatePath("/admin", "layout");
  redirect(volver(dia));
}
