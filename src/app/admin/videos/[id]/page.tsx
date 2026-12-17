import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { urlSitio } from "@/lib/sitio";
import { QR_BASE } from "@/lib/video/qr";
import { borrarVideo } from "../actions";
import { Qr } from "../Qr";
import { VideoForm } from "../VideoForm";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> };

export default async function DetalleVideo({ params, searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { data: video } = await supabase.from("videos").select("*").eq("id", id.data).maybeSingle();
  if (!video) notFound();
  const url = `${await urlSitio()}/v/${video.slug}`;
  const { aviso } = await searchParams;

  return (
    <>
      <Link href="/admin/videos" className="text-sm underline">Volver a Videos</Link>
      <h1 className="titulo mt-4 mb-2 text-3xl">{video.title}</h1>
      <p className="mb-6 text-sm">
        <a href={url} target="_blank" rel="noopener noreferrer" className="font-mono break-all underline">{url}</a> · Reproducciones: {video.views}
        {!video.is_active && " · Apagado: quien escanee verá que no está disponible"}
      </p>
      {/\/\/(localhost|127\.0\.0\.1)/.test(url) && (
        <p role="alert" className="mb-4 max-w-2xl border border-laboratorio p-3 text-sm">
          Esta dirección solo funciona en este computador. No imprimas el QR hasta que el sitio esté publicado.
        </p>
      )}
      <Qr id={video.id} slug={video.slug} url={url} inicial={{ ...QR_BASE, ...video.qr_options }} />

      <h2 className="titulo mt-10 mb-4 text-xl">Video y datos</h2>
      <p className="mb-4 max-w-md text-sm text-plata">Puedes cambiar el video sin volver a imprimir el QR.</p>
      <VideoForm video={video} />

      <form action={borrarVideo} className="mt-12 flex max-w-md flex-col items-start gap-2 border-t border-borde pt-4">
        <input type="hidden" name="id" value={video.id} />
        {aviso === "confirmar" && <p role="alert" className="text-sm text-laboratorio">Marca la casilla para confirmar.</p>}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirmar" className="size-4 accent-tinta" /> Quiero borrar este video. El QR impreso dejará de funcionar y no se puede deshacer.
        </label>
        <button className="boton-borde boton-chico text-laboratorio">Borrar video</button>
      </form>
    </>
  );
}
