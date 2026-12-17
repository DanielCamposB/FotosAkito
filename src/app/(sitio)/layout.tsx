import Link from "next/link";
import { IconMapPin, IconShoppingBag, IconUserCircle } from "@tabler/icons-react";
import { IconoRed } from "@/components/IconoRed";
import { CarritoCajon } from "@/components/carrito/Carrito";
import { Olas } from "@/components/Olas";
import { createClient } from "@/lib/supabase/server";
import { leerAjustes, leerRedes } from "@/lib/contenido/leer";

export default async function SitioLayout({ children }: { children: React.ReactNode }) {
  const [{ contacto }, redes, supabase] = await Promise.all([leerAjustes(), leerRedes(), createClient()]);
  const conSesion = Boolean((await supabase.auth.getClaims()).data?.claims);
  return (
    <>
      {children}
      <CarritoCajon conSesion={conSesion} />
      <footer className="relative mt-16 bg-cuarto px-4 py-10 text-sm text-espuma md:px-8">
        <Olas className="absolute inset-x-0 bottom-full text-cuarto" />
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="titulo text-xl">Fotos Akito</p>
          {contacto && <p className="flex items-center gap-2"><IconMapPin size={18} aria-hidden="true" />{contacto.direccion}</p>}
          <ul className="flex flex-wrap gap-2">
            {redes.map((r) => (
              <li key={r.id}>
                <a className="icono-nav con-nombre" data-nombre={r.network} aria-label={r.network} href={r.url} target="_blank" rel="noopener noreferrer"><IconoRed nombre={r.network} /></a>
              </li>
            ))}
            <li><Link className="icono-nav con-nombre" data-nombre="Tienda" aria-label="Tienda" href="/tienda"><IconShoppingBag aria-hidden="true" /></Link></li>
            <li>
              <Link className="icono-nav con-nombre" data-nombre={conSesion ? "Mi cuenta" : "Ingresar"} aria-label={conSesion ? "Mi cuenta" : "Ingresar"} href={conSesion ? "/cuenta" : "/ingresar"}>
                <IconUserCircle aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
