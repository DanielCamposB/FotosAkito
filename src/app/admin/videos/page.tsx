import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { VideoForm } from "./VideoForm";

export default async function Videos() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("videos").select("id, slug, title, is_active, views").order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron leer los videos.");

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Videos y QR</h1>
      {data.length === 0 ? (
        <p className="mb-8 text-plata">Todavía no hay videos.</p>
      ) : (
        <ul className="mb-10 max-w-3xl">
          {data.map((v) => (
            <li key={v.id} className="border-t border-borde">
              <Link href={`/admin/videos/${v.id}`} className="flex flex-wrap justify-between gap-2 py-3 hover:underline">
                <span className="font-semibold">{v.title}</span>
                <span className="font-mono text-xs">/v/{v.slug} · Reproducciones: {v.views} · {v.is_active ? "Activo" : "Apagado"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h2 className="titulo mb-4 text-xl">Crear video</h2>
      <VideoForm />
    </>
  );
}
