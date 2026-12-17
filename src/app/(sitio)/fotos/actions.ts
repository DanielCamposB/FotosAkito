"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { firmarSesion, huella, normalizar } from "@/lib/albumes/clave";
import { COOKIE_ALBUM, disponible } from "@/lib/albumes/servidor";
import { createAdminClient } from "@/lib/supabase/admin";

const DIAS = 7;

export async function entrarAlbum(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const clave = normalizar(String(form.get("clave") ?? "").slice(0, 40));
  const db = createAdminClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const { data: ok } = await db.rpc("permitir", { p_key: `clave:${ip}`, p_max: 10, p_minutos: 10 });
  if (!ok) return { error: "Demasiados intentos. Espera unos minutos." };

  const { data: album } = await db.from("albums").select("id, code_hash, is_active, expires_at").eq("code_hash", huella(clave)).maybeSingle();
  // El mismo mensaje para clave errada, álbum apagado o vencido.
  if (!album || !disponible(album)) return { error: "Esa clave no abre ningún álbum vigente." };

  (await cookies()).set(COOKIE_ALBUM, firmarSesion(album.id, album.code_hash, Date.now() + DIAS * 86400_000), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DIAS * 86400,
  });
  redirect("/fotos/album");
}

export async function salirAlbum() {
  (await cookies()).delete(COOKIE_ALBUM);
  redirect("/fotos");
}
