"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { contactoSchema } from "@/lib/contacto";

export type ContactoState = {
  ok?: boolean;
  error?: string;
  errores?: Record<string, string>;
  valores?: Record<string, string>;
};

export async function guardarContacto(_prev: ContactoState, form: FormData): Promise<ContactoState> {
  const { supabase } = await requireAdmin();
  const valores = Object.fromEntries(
    Object.keys(contactoSchema.shape).map((k) => [k, String(form.get(k) ?? "")]),
  );
  const parsed = contactoSchema.safeParse(valores);
  if (!parsed.success) {
    const errores = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { errores, valores };
  }
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: "contacto", value: parsed.data, is_public: true });
  if (error) return { error: "No se pudo guardar. Inténtalo de nuevo.", valores };
  revalidatePath("/");
  return { ok: true, valores: parsed.data };
}
