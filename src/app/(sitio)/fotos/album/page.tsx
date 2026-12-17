import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Album, type Formato } from "@/components/album/Album";
import { Encabezado } from "@/components/tienda/Encabezado";
import { albumAbierto, albumPedido } from "@/lib/albumes/servidor";
import { createAdminClient } from "@/lib/supabase/admin";
import { leerCatalogo } from "@/lib/tienda/leer";
import { salirAlbum } from "../actions";

export const metadata: Metadata = { title: "Mi álbum", robots: { index: false }, referrer: "no-referrer" };

export default async function PaginaAlbum() {
  const db = createAdminClient();
  const pedido = await albumPedido();
  if (!pedido) redirect("/fotos");
  // Las fotos se leen mientras se valida la clave; si no es válida, no se usan.
  const [album, { data: fotos, error }, catalogo] = await Promise.all([
    albumAbierto(),
    db.from("album_photos").select("id, name, preview_path").eq("album_id", pedido).order("name"),
    leerCatalogo(),
  ]);
  if (!album || album.id !== pedido) redirect("/fotos");
  if (error) throw new Error("No se pudo leer el álbum.");
  const firmas = fotos.length ? (await db.storage.from("album-vistas").createSignedUrls(fotos.map((f) => f.preview_path), 3600)).data ?? [] : [];
  const enlace = new Map(firmas.map((f) => [f.path, f.signedUrl]));

  const formatos: Formato[] = catalogo
    .filter((p) => p.categoria.kind === "digital" || p.categoria.kind === "impresion")
    .flatMap((p) =>
      p.variantes
        .filter((v) => v.pricing_mode === "fijo" && v.price_clp !== null)
        .map((v) => ({ id: v.id, nombre: `${p.name} ${v.name}`, precio: v.price_clp!, digital: p.categoria.kind === "digital" })),
    );

  return (
    <>
      <Encabezado />
      <main className="min-h-dvh bg-cuarto px-4 py-8 text-espuma md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h1 className="titulo text-3xl md:text-4xl">{album.title}</h1>
            <form action={salirAlbum}><button className="boton-borde boton-chico">Cerrar álbum</button></form>
          </div>
          {fotos.length === 0 ? (
            <p>Este álbum todavía no tiene fotos.</p>
          ) : (
            <Album
              fotos={fotos.flatMap((f) => (enlace.get(f.preview_path) ? [{ id: f.id, nombre: f.name, src: enlace.get(f.preview_path)! }] : []))}
              formatos={formatos}
              descargable={album.allow_download}
            />
          )}
        </div>
      </main>
    </>
  );
}
