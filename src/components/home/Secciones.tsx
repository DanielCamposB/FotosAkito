import { IconBrandWhatsapp, IconMail, IconMapPin } from "@tabler/icons-react";
import { IconoRed } from "@/components/IconoRed";
import Image from "next/image";
import Link from "next/link";
import type { Contacto } from "@/lib/contacto";
import type { SobreMi } from "@/lib/contenido/ajustes";
import type { Evento, Red, Servicio, Trabajo } from "@/lib/contenido/leer";
import { fechaLarga } from "@/lib/fechas";
import { urlImagen } from "@/lib/imagen";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { Galeria } from "./Galeria";

const seccion = "mx-auto max-w-6xl scroll-mt-6 px-4 py-20 md:px-8";
const encabezado = "titulo revelar mb-10 text-3xl md:text-5xl";

export const piezas = (trabajos: Trabajo[]) =>
  trabajos.map((t) => ({ id: t.id, src: urlImagen(t.image_path), titulo: t.title, categoria: t.category }));

export function UltimosTrabajos({ trabajos }: { trabajos: Trabajo[] }) {
  const destacados = trabajos.filter((t) => t.is_featured);
  return (
    <section id="trabajos" className={seccion}>
      <h2 className={encabezado}>Últimos trabajos</h2>
      <Galeria piezas={piezas((destacados.length ? destacados : trabajos).slice(0, 6))} />
      <Link href="/trabajos" className="boton mt-12">Ver todos</Link>
    </section>
  );
}

export function Eventos({ eventos }: { eventos: Evento[] }) {
  return (
    <section id="eventos" className={seccion}>
      <h2 className={encabezado}>Eventos y actividades</h2>
      <ul className="flex flex-col gap-12">
        {eventos.map((e) => (
          <li key={e.id} className="revelar grid gap-4 md:grid-cols-[7fr_5fr] md:items-end md:gap-8">
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl">
              <Image src={urlImagen(e.image_path)} alt={e.title} fill sizes="(max-width: 768px) 100vw, 650px" className="object-cover" />
            </div>
            <div className="border-t border-tinta pt-3">
              <time dateTime={e.event_date} className="font-mono text-xs text-plata">{fechaLarga(e.event_date)}</time>
              <h3 className="titulo mt-2 text-2xl">{e.title}</h3>
              {e.description && <p className="mt-2 max-w-[55ch] text-plata">{e.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

type OfrezcoProps = { servicios: Servicio[]; whatsapp?: string; enlaces: Map<string, string> };

export function Ofrezco({ servicios, whatsapp, enlaces }: OfrezcoProps) {
  return (
    <section id="ofrezco" className={seccion}>
      <h2 className={encabezado}>Qué ofrezco</h2>
      <ul>
        {servicios.map((s) => {
          // Con producto publicado lleva a la tienda; si no, se consulta por WhatsApp.
          const producto = s.product_id ? enlaces.get(s.product_id) : undefined;
          return (
          <li key={s.id} className="revelar border-t border-tinta">
            <a href={producto ?? enlaceWhatsapp(whatsapp, `Hola, quiero consultar por: ${s.title}`)} className="group flex items-center gap-4 py-6">
              {s.image_path && (
                <span className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-2xl md:w-40">
                  <Image src={urlImagen(s.image_path)} alt="" fill sizes="160px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                </span>
              )}
              <span className="grid flex-1 gap-1 md:grid-cols-2 md:items-baseline md:gap-8">
                <span className="titulo text-xl group-hover:text-laboratorio md:text-3xl">{s.title}</span>
                <span className="text-plata">{s.description}</span>
              </span>
              <span className="boton-borde boton-chico">{producto ? "Ver precios" : "Consultar"}</span>
            </a>
          </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SobreElFotografo({ datos }: { datos: SobreMi }) {
  return (
    <section id="sobre_mi" className={`${seccion} grid gap-8 ${datos.image_path ? "md:grid-cols-[5fr_7fr]" : ""}`}>
      {datos.image_path && (
        <div className="revelar relative aspect-[4/5] overflow-hidden rounded-3xl">
          <Image src={urlImagen(datos.image_path)} alt={datos.alt} fill sizes="(max-width: 768px) 100vw, 450px" className="object-cover" />
        </div>
      )}
      <div>
        <h2 className={encabezado}>{datos.titulo}</h2>
        <p className="revelar max-w-[60ch] text-lg leading-relaxed whitespace-pre-line">{datos.texto}</p>
      </div>
    </section>
  );
}

export function ContactoSeccion({ contacto, redes }: { contacto: Contacto; redes: Red[] }) {
  return (
    <section id="contacto" className={seccion}>
      <h2 className={encabezado}>Contacto</h2>
      <div className="revelar grid gap-8 border-t border-tinta pt-6 md:grid-cols-2">
        <div>
          <a className="boton inline-flex items-center gap-2" href={enlaceWhatsapp(contacto.whatsapp, "Hola, vi tu sitio y quiero hacer una consulta.")}>
            <IconBrandWhatsapp size={20} aria-hidden="true" /> Escríbeme por WhatsApp
          </a>
          <p className="mt-6 flex items-center gap-3">
            <IconMail size={22} aria-hidden="true" className="shrink-0 text-laboratorio" />
            <a className="underline" href={`mailto:${contacto.email}`}>{contacto.email}</a>
          </p>
          <p className="mt-3 flex items-center gap-3">
            <IconMapPin size={22} aria-hidden="true" className="shrink-0 text-laboratorio" />
            {contacto.direccion}
          </p>
        </div>
        {redes.length > 0 && (
          <ul className="flex flex-wrap items-start gap-4">
            {redes.map((r) => (
              <li key={r.id}>
                <a className="boton-icono con-nombre size-16" data-nombre={r.network} aria-label={r.network} href={r.url} target="_blank" rel="noopener noreferrer">
                  <IconoRed nombre={r.network} size={32} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
