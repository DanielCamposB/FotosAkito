"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; aviso?: string; email?: string };

async function destino(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { data } = await supabase.from("profiles").select("role").eq("id", id).single();
  return data?.role === "admin" ? "/admin" : "/cuenta";
}

export async function ingresar(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const supabase = await createClient();

  if (form.get("modo") === "crear") {
    if (password.length < 10) return { error: "La contraseña debe tener al menos 10 caracteres.", email };
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: "No pudimos crear la cuenta. Revisa el correo o intenta ingresar.", email };
    if (!data.session) return { aviso: "Revisa tu correo para confirmar la cuenta.", email };
    redirect("/cuenta");
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "No pudimos ingresar. Revisa el correo y la contraseña.", email };
  redirect(await destino(supabase, data.user.id));
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/ingresar");
}
