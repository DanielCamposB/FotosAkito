import Link from "next/link";
import { IconArrowDown, IconArrowUp, IconEye, IconEyeOff, IconPencil } from "@tabler/icons-react";
import { alternarItem, moverItem } from "@/app/admin/contenido/actions";
import { colecciones, type Coleccion, type ColeccionId } from "@/lib/contenido/colecciones";
import { urlImagen } from "@/lib/imagen";
import { BorrarBoton } from "./Formularios";

export type Fila = { id: string; is_active: boolean; [columna: string]: unknown };

export const fotoDe = (f: Record<string, unknown>) =>
  typeof f.image_path === "string" && f.image_path ? urlImagen(f.image_path) : undefined;

type Props = {
  coleccion: ColeccionId;
  filas: Fila[];
  editarHref: (id: string) => string;
  padre?: string;
  detalle?: (f: Fila) => React.ReactNode;
};

/** Lista del panel con ordenar, ocultar, editar y borrar. */
export function Lista({ coleccion, filas, editarHref, padre, detalle }: Props) {
  const c: Coleccion = colecciones[coleccion];
  const boton = "boton-icono con-nombre";
  const ocultos = (id: string) => (
    <>
      <input type="hidden" name="coleccion" value={coleccion} />
      <input type="hidden" name="id" value={id} />
      {padre && <input type="hidden" name="padre" value={padre} />}
    </>
  );

  if (filas.length === 0) return <p className="text-plata">Todavía no hay nada aquí.</p>;
  return (
    <ol className="max-w-3xl">
      {filas.map((f, i) => {
        const nombre = String(f[c.etiqueta]);
        return (
          <li key={f.id} className="flex flex-wrap items-center gap-3 border-t border-borde py-3">
            {fotoDe(f) && (
              // eslint-disable-next-line @next/next/no-img-element -- miniatura del panel
              <img src={fotoDe(f)} alt="" className="size-14 rounded-xl object-cover" />
            )}
            <span className={`min-w-40 flex-1 font-medium ${f.is_active ? "" : "text-plata"}`}>
              {nombre}
              {!f.is_active && <span className="ml-2 font-mono text-xs">oculto</span>}
              {detalle && <span className="block font-mono text-xs font-normal text-plata">{detalle(f)}</span>}
            </span>
            <form action={moverItem} className="flex gap-2">
              {ocultos(f.id)}
              <button name="paso" value="-1" className={boton} disabled={i === 0} data-nombre="Subir" aria-label={`Subir ${nombre}`}><IconArrowUp size={18} /></button>
              <button name="paso" value="1" className={boton} disabled={i === filas.length - 1} data-nombre="Bajar" aria-label={`Bajar ${nombre}`}><IconArrowDown size={18} /></button>
            </form>
            <form action={alternarItem}>
              {ocultos(f.id)}
              <button name="activar" value={String(!f.is_active)} className={boton} data-nombre={f.is_active ? "Ocultar" : "Mostrar"} aria-label={`${f.is_active ? "Ocultar" : "Mostrar"} ${nombre}`}>
                {f.is_active ? <IconEye size={18} /> : <IconEyeOff size={18} />}
              </button>
            </form>
            <Link href={editarHref(f.id)} className={boton} data-nombre="Editar" aria-label={`Editar ${nombre}`}><IconPencil size={18} /></Link>
            <BorrarBoton coleccion={coleccion} id={f.id} nombre={nombre} />
          </li>
        );
      })}
    </ol>
  );
}
