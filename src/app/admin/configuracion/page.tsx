import Link from "next/link";
import { leerComoAdmin } from "@/lib/auth";
import { ContactoForm } from "./form";

export default async function Configuracion() {
  const { datos: { data, error } } = await leerComoAdmin((supabase) => supabase.from("site_settings").select("value").eq("key", "contacto").maybeSingle());
  if (error) throw new Error("No se pudo leer la configuración.");
  return (
    <>
      <h1 className="titulo mb-2 text-3xl">Configuración</h1>
      <p className="mb-8 text-plata">Datos de contacto que se muestran en el sitio. Las redes sociales se editan en Contenido del inicio.</p>
      <Link href="/admin/configuracion/envios" className="mb-8 inline-block text-sm font-semibold underline">Costos de envío por comuna</Link>
      <ContactoForm inicial={(data?.value ?? {}) as Record<string, string>} />
    </>
  );
}
