import { IconArrowDown, IconArrowUp, IconEye, IconEyeOff } from "@tabler/icons-react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { nombresSecciones, ordenarSecciones } from "@/lib/contenido/ajustes";
import { colecciones } from "@/lib/contenido/colecciones";
import { cambiarSecciones } from "./actions";

export default async function Contenido() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", "secciones").maybeSingle();
  if (error) throw new Error("No se pudo leer el contenido.");
  const secciones = ordenarSecciones(data?.value);
  const enlaces = [
    ["/admin/contenido/textos", "Textos de portada y Sobre mí"],
    ...Object.entries(colecciones).filter(([, c]) => c.grupo === "contenido").map(([id, c]) => [`/admin/contenido/${id}`, c.titulo]),
  ];
  const boton = "boton-icono con-nombre";

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Contenido del inicio</h1>
      <ul className="mb-12 max-w-xl">
        {enlaces.map(([href, texto]) => (
          <li key={href} className="border-t border-tinta">
            <Link href={href} className="block py-3 font-semibold hover:text-laboratorio">{texto}</Link>
          </li>
        ))}
      </ul>

      <h2 className="titulo mb-2 text-2xl">Orden de las secciones</h2>
      <p className="mb-4 max-w-xl text-plata">La portada siempre va primero. Una sección sin contenido no se muestra.</p>
      <ol className="max-w-xl">
        {secciones.map((s, i) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 border-t border-borde py-3">
            <span className={`flex-1 font-medium ${s.activa ? "" : "text-plata line-through"}`}>{nombresSecciones[s.id]}</span>
            <form action={cambiarSecciones} className="flex gap-2">
              <input type="hidden" name="id" value={s.id} />
              <button name="accion" value="subir" className={boton} disabled={i === 0} data-nombre="Subir" aria-label={`Subir ${nombresSecciones[s.id]}`}><IconArrowUp size={18} /></button>
              <button name="accion" value="bajar" className={boton} disabled={i === secciones.length - 1} data-nombre="Bajar" aria-label={`Bajar ${nombresSecciones[s.id]}`}><IconArrowDown size={18} /></button>
              <button name="accion" value="alternar" className={boton} data-nombre={s.activa ? "Ocultar" : "Mostrar"} aria-label={`${s.activa ? "Ocultar" : "Mostrar"} ${nombresSecciones[s.id]}`}>
                {s.activa ? <IconEye size={18} /> : <IconEyeOff size={18} />}
              </button>
            </form>
          </li>
        ))}
      </ol>
    </>
  );
}
