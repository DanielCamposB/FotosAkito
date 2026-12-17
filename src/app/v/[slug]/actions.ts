"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export async function contarVista(slug: string) {
  if (typeof slug !== "string" || !/^[a-z0-9]{4,12}$/.test(slug)) return;
  const db = createAdminClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  // Holgado, porque varias personas pueden compartir la red de un evento.
  const { data: ok } = await db.rpc("permitir", { p_key: `video:${slug}:${ip}`, p_max: 20, p_minutos: 10 });
  if (ok) await db.rpc("contar_vista", { p_slug: slug });
}
