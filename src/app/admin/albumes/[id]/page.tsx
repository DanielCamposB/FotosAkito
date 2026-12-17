/* eslint-disable @next/next/no-img-element -- enlaces temporales de almacenamiento privado */
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { descifrar } from "@/lib/albumes/clave";
import { requireAdmin } from "@/lib/auth";
import { leerReservas } from "@/lib/reservas-admin";
import { borrarAlbum, borrarFoto, cambiarClave, enviarClave, guardarAlbum } from "../actions";
import { CamposAlbum } from "../Campos";
import { Subida } from "../Subida";

const avisos: Record<string, string> = {
  creado: "Álbum creado. Sube las fotos y entrega la clave.",
  guardado: "Cambios guardados.",
  clave: "Clave nueva lista. La anterior dejó de funcionar.",
  enviado: "Correo enviado.",
  "no-enviado": "No se envió el correo: falta configurar Resend. Entrega la clave tú.",
  "sin-correo": "Guarda primero el correo del cliente.",
  datos: "Revisa los datos.",
  vendida: "No se puede borrar: hay fotos compradas. Puedes apagar el álbum.",
  confirmar: "Marca la casilla para confirmar que quieres borrar el álbum.",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> };

export default async function DetalleAlbum({ params, searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { data: album } = await supabase.from("albums").select("*").eq("id", id.data).maybeSingle();
  if (!album) notFound();

  const [{ data: fotos, error }, reservas, { aviso }] = await Promise.all([
    supabase.from("album_photos").select("id, name, preview_path").eq("album_id", album.id).order("name"),
    leerReservas(supabase, "2000-01-01", "2100-01-01"),
    searchParams,
  ]);
  if (error) throw new Error("No se pudieron leer las fotos.");
  const firmas = fotos.length ? (await supabase.storage.from("album-vistas").createSignedUrls(fotos.map((f) => f.preview_path), 3600)).data ?? [] : [];
  const enlace = new Map(firmas.map((f) => [f.path, f.signedUrl]));
  const oculto = <input type="hidden" name="id" value={album.id} />;

  return (
    <>
      <Link href="/admin/albumes" className="text-sm underline">Volver a Álbumes</Link>
      <h1 className="titulo mt-4 mb-4 text-3xl">{album.title}</h1>
      {aviso && avisos[aviso] && <p role="status" className="mb-4 max-w-2xl border border-tinta p-3 text-sm">{avisos[aviso]}</p>}

      <div className="mb-8 max-w-2xl">
        <p className="text-sm">Clave para el cliente (entra en <Link className="underline" href="/fotos">/fotos</Link>)</p>
        <p className="my-2 font-mono text-3xl tracking-widest select-all">{descifrar(album.code_encrypted)}</p>
        <div className="flex flex-wrap gap-4 text-sm">
          <form action={enviarClave}>{oculto}<button className="boton-borde boton-chico">Enviar por correo</button></form>
          <form action={cambiarClave}>{oculto}<button className="boton-borde boton-chico">Cambiar la clave</button></form>
        </div>
      </div>

      <div className="max-w-2xl"><Subida albumId={album.id} /></div>
      <ul className="my-6 grid max-w-4xl grid-cols-3 gap-3 md:grid-cols-5">
        {fotos.map((f) => (
          <li key={f.id}>
            {enlace.get(f.preview_path) && <img src={enlace.get(f.preview_path)!} alt={f.name} loading="lazy" className="aspect-square w-full object-cover" />}
            <p className="truncate font-mono text-xs">{f.name}</p>
            <form action={borrarFoto}>
              {<input type="hidden" name="id" value={f.id} />}
              <input type="hidden" name="album" value={album.id} />
              <button className="boton-borde boton-chico mt-1">Borrar</button>
            </form>
          </li>
        ))}
      </ul>

      <h2 className="titulo mt-10 mb-4 text-xl">Datos del álbum</h2>
      <form action={guardarAlbum} key={JSON.stringify(album)} className="flex max-w-md flex-col gap-4">
        {oculto}
        <CamposAlbum album={album} reservas={reservas.filter((r) => r.confirmada)} />
        <button className="boton self-start">Guardar cambios</button>
      </form>

      <form action={borrarAlbum} className="mt-12 flex max-w-md flex-col items-start gap-2 border-t border-borde pt-4">
        {oculto}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirmar" className="size-4 accent-tinta" /> Quiero borrar este álbum y todas sus fotos. No se puede deshacer.
        </label>
        <button className="boton-borde boton-chico text-laboratorio">Borrar álbum</button>
      </form>
    </>
  );
}
