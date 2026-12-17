import Link from "next/link";
import { PortadaForm, SobreMiForm } from "@/components/admin/Formularios";
import { requireAdmin } from "@/lib/auth";
import type { Portada, SobreMi } from "@/lib/contenido/ajustes";
import { urlImagen } from "@/lib/imagen";

export default async function Textos() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("key, value").in("key", ["portada", "sobre_mi"]);
  if (error) throw new Error("No se pudieron leer los textos.");
  const ajustes = Object.fromEntries(data.map((f) => [f.key, f.value]));
  const sobreMi = ajustes.sobre_mi as SobreMi | undefined;
  return (
    <>
      <Link href="/admin/contenido" className="text-sm underline">Volver a Contenido</Link>
      <h1 className="titulo mt-4 mb-6 text-3xl">Portada</h1>
      <PortadaForm inicial={ajustes.portada as Portada | undefined} />
      <h2 className="titulo mt-12 mb-6 text-2xl">Sobre mí</h2>
      <SobreMiForm inicial={sobreMi} foto={sobreMi?.image_path ? urlImagen(sobreMi.image_path) : undefined} />
    </>
  );
}
