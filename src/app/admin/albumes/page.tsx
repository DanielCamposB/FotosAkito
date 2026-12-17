import Link from "next/link";
import { leerComoAdmin } from "@/lib/auth";
import { fechaLarga, hoyChile } from "@/lib/fechas";
import { leerReservas } from "@/lib/reservas-admin";
import { crearAlbum } from "./actions";
import { CamposAlbum } from "./Campos";

export default async function Albumes({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const { datos: [{ data, error }, reservas] } = await leerComoAdmin((supabase) => Promise.all([
    supabase.from("albums").select("id, title, client_name, expires_at, is_active, album_photos(count)").order("created_at", { ascending: false }),
    leerReservas(supabase, "2000-01-01", "2100-01-01"),
  ]));
  if (error) throw new Error("No se pudieron leer los álbumes.");
  const hoy = hoyChile();

  return (
    <>
      <h1 className="titulo mb-6 text-3xl">Álbumes</h1>
      {data.length === 0 ? (
        <p className="mb-8 text-plata">Todavía no hay álbumes.</p>
      ) : (
        <ul className="mb-10 max-w-3xl">
          {data.map((a) => (
            <li key={a.id} className="border-t border-borde">
              <Link href={`/admin/albumes/${a.id}`} className="flex flex-wrap justify-between gap-2 py-3 hover:underline">
                <span className="font-semibold">{a.title}{a.client_name && ` · ${a.client_name}`}</span>
                <span className="font-mono text-xs">
                  {a.album_photos[0]?.count ?? 0} fotos · {!a.is_active ? "Apagado" : a.expires_at && a.expires_at < hoy ? "Vencido" : a.expires_at ? `Hasta ${fechaLarga(a.expires_at)}` : "Activo"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h2 className="titulo mb-4 text-xl">Crear álbum</h2>
      {aviso === "datos" && <p role="alert" className="mb-3 text-sm text-laboratorio">Revisa los datos.</p>}
      <form action={crearAlbum} className="flex max-w-md flex-col gap-4">
        <CamposAlbum reservas={reservas.filter((r) => r.confirmada)} />
        <button className="boton self-start">Crear álbum</button>
      </form>
    </>
  );
}
