"use client";

import { startTransition, useActionState, useState } from "react";
import { IconTrash } from "@tabler/icons-react";
import { borrarItem, guardarItem, guardarPortada, guardarSobreMi, type Estado } from "@/app/admin/contenido/actions";
import type { Portada, SobreMi } from "@/lib/contenido/ajustes";
import { colecciones, type Coleccion, type ColeccionId } from "@/lib/contenido/colecciones";
import { ImagenInput } from "./ImagenInput";

type Accion = (prev: Estado, form: FormData) => Promise<Estado>;

// Se envía a mano para que React no vacíe los campos cuando hay un error.
function useEnvio(accion: Accion) {
  const [estado, enviar, enviando] = useActionState<Estado, FormData>(accion, {});
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  };
  return { estado, enviando, onSubmit };
}

function Pie({ estado, enviando, ocupado, texto }: { estado: Estado; enviando: boolean; ocupado?: boolean; texto: string }) {
  return (
    <>
      <button className="boton self-start" disabled={enviando || ocupado}>{enviando ? "Guardando…" : texto}</button>
      <p role="status" className="text-sm">
        {estado.ok && "Cambios guardados."}
        {estado.error && <span className="text-laboratorio">{estado.error}</span>}
        {estado.errores && <span className="text-laboratorio">Revisa los campos marcados.</span>}
      </p>
    </>
  );
}

const Falta = ({ texto }: { texto?: string }) => (texto ? <span className="text-laboratorio">{texto}</span> : null);
const etiqueta = "flex flex-col gap-2 text-sm font-medium";

type ItemProps = {
  coleccion: ColeccionId;
  item?: Record<string, unknown>;
  foto?: string;
  padre?: string;
  /** Opciones de los select que salen de la base de datos, por nombre de campo. */
  opciones?: Record<string, [string, string][]>;
};

export function ItemForm({ coleccion, item, foto, padre, opciones }: ItemProps) {
  const c: Coleccion = colecciones[coleccion];
  const { estado, enviando, onSubmit } = useEnvio(guardarItem);
  const [ocupado, setOcupado] = useState(false);

  return (
    // La clave limpia el formulario después de agregar.
    <form key={item ? "editar" : (estado.ok ?? "nuevo")} onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
      <input type="hidden" name="coleccion" value={coleccion} />
      {item && <input type="hidden" name="id" value={String(item.id)} />}
      {padre && <input type="hidden" name="padre" value={padre} />}
      {c.recorte && <ImagenInput recorte={c.recorte} actual={foto} onOcupado={setOcupado} />}
      <Falta texto={estado.errores?.imagen} />
      {c.campos.map((f) =>
        f.type === "checkbox" ? (
          <label key={f.name} className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name={f.name} defaultChecked={Boolean(item?.[f.name])} className="size-4 accent-tinta" />
            {f.label}
          </label>
        ) : (
          <label key={f.name} className={etiqueta}>
            {f.label}
            {f.type === "select" ? (
              <select name={f.name} className="campo" defaultValue={String(item?.[f.name] ?? "")}>
                {!f.opciones && <option value="">Elegir…</option>}
                {(f.opciones ?? opciones?.[f.name] ?? []).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea name={f.name} rows={3} className="campo" defaultValue={String(item?.[f.name] ?? "")} />
            ) : (
              <input name={f.name} type={f.type === "number" ? "text" : f.type} inputMode={f.type === "number" ? "numeric" : undefined} className="campo" defaultValue={String(item?.[f.name] ?? "")} />
            )}
            <Falta texto={estado.errores?.[f.name]} />
          </label>
        ),
      )}
      <Pie estado={estado} enviando={enviando} ocupado={ocupado} texto={item ? "Guardar cambios" : `Agregar ${c.singular}`} />
    </form>
  );
}

export function BorrarBoton({ coleccion, id, nombre }: { coleccion: ColeccionId; id: string; nombre: string }) {
  return (
    <form
      action={borrarItem}
      onSubmit={(e) => {
        if (!confirm(`¿Borrar "${nombre}"? No se puede deshacer. Si solo quieres ocultarlo, usa "Ocultar".`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="coleccion" value={coleccion} />
      <input type="hidden" name="id" value={id} />
      <button className="boton-icono con-nombre text-laboratorio" data-nombre="Borrar" aria-label={`Borrar ${nombre}`}><IconTrash size={18} /></button>
    </form>
  );
}

export function PortadaForm({ inicial }: { inicial?: Portada }) {
  const { estado, enviando, onSubmit } = useEnvio(guardarPortada);
  return (
    <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
      <label className={etiqueta}>
        Título grande (cada línea se muestra por separado)
        <textarea name="titulo" rows={2} className="campo" defaultValue={inicial?.titulo} />
        <Falta texto={estado.errores?.titulo} />
      </label>
      <label className={etiqueta}>
        Nombre del fotógrafo
        <input name="nombre" className="campo" defaultValue={inicial?.nombre} />
        <Falta texto={estado.errores?.nombre} />
      </label>
      <Pie estado={estado} enviando={enviando} texto="Guardar portada" />
    </form>
  );
}

export function SobreMiForm({ inicial, foto }: { inicial?: SobreMi; foto?: string }) {
  const { estado, enviando, onSubmit } = useEnvio(guardarSobreMi);
  const [ocupado, setOcupado] = useState(false);
  return (
    <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
      <label className={etiqueta}>
        Título
        <input name="titulo" className="campo" defaultValue={inicial?.titulo ?? "Sobre mí"} />
        <Falta texto={estado.errores?.titulo} />
      </label>
      <label className={etiqueta}>
        Texto (déjalo vacío para no mostrar la sección)
        <textarea name="texto" rows={6} className="campo" defaultValue={inicial?.texto} />
        <Falta texto={estado.errores?.texto} />
      </label>
      <ImagenInput recorte={4 / 5} actual={foto} onOcupado={setOcupado} />
      <Falta texto={estado.errores?.imagen} />
      {foto && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="quitar_foto" className="size-4 accent-tinta" /> Quitar la foto
        </label>
      )}
      <label className={etiqueta}>
        Descripción de la foto
        <input name="alt" className="campo" defaultValue={inicial?.alt} />
        <Falta texto={estado.errores?.alt} />
      </label>
      <Pie estado={estado} enviando={enviando} ocupado={ocupado} texto="Guardar Sobre mí" />
    </form>
  );
}
