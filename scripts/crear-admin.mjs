// Crea (o promueve) la cuenta de administrador.
// Uso: npm run crear-admin   (lee ADMIN_EMAIL y ADMIN_PASSWORD de .env.local)
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!url || !secret || !email || !password) {
  console.error("Faltan variables en .env.local: URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL o ADMIN_PASSWORD.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { persistSession: false } });

let id;
const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
if (data?.user) id = data.user.id;
else if (error?.code === "email_exists") {
  const { data: list, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  id = list.users.find((u) => u.email === email)?.id;
}
if (!id) throw error;

const { error: roleError } = await supabase.from("profiles").update({ role: "admin" }).eq("id", id);
if (roleError) throw roleError;
console.log("Cuenta de administrador lista.");
