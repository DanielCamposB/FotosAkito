import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { almacen } from "@/lib/video/almacen";
import { insertable } from "@/lib/video/enlaces";
import { Reproductor } from "./Reproductor";

// El enlace al archivo es temporal: la página se arma en cada visita.
export const dynamic = "force-dynamic";

const buscar = cache(async (slug: string) => {
  if (!/^[a-z0-9]{4,12}$/.test(slug)) return null;
  const { data, error } = await createAdminClient()
    .from("videos")
    .select("slug, title, description, source, path, url")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer el video.");
  return data;
});

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const video = await buscar((await params).slug.toLowerCase());
  return { title: video?.title ?? "Video no disponible", robots: { index: false } };
}

export default async function Video({ params }: Props) {
  const video = await buscar((await params).slug.toLowerCase());
  if (!video) notFound();
  const archivo = video.source === "archivo";
  const src = archivo ? await almacen().enlace(video.path, 4 * 3600) : insertable(video.url);
  if (!src) notFound();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-cuarto px-4 py-10 text-center text-espuma">
      <h1 className="titulo text-3xl">{video.title}</h1>
      <Reproductor slug={video.slug} titulo={video.title} src={src} archivo={archivo} />
      {video.description && <p className="max-w-prose whitespace-pre-line">{video.description}</p>}
      <Link href="/" className="text-sm underline">Fotos Akito</Link>
    </main>
  );
}
