import type { Metadata } from "next";
import { Fragment } from "react";
import { Portada } from "@/components/home/Portada";
import { ContactoSeccion, Eventos, Ofrezco, SobreElFotografo, UltimosTrabajos } from "@/components/home/Secciones";
import { leerAjustes, leerCarrete, leerEventos, leerRedes, leerServicios, leerTrabajos } from "@/lib/contenido/leer";
import { urlImagen } from "@/lib/imagen";
import { datosNegocio } from "@/lib/seo";
import { URL_PUBLICA } from "@/lib/sitio";
import { leerCatalogo } from "@/lib/tienda/leer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Inicio() {
  const [ajustes, carrete, trabajos, eventos, servicios, redes, catalogo] = await Promise.all([
    leerAjustes(), leerCarrete(), leerTrabajos(), leerEventos(), leerServicios(), leerRedes(), leerCatalogo(),
  ]);
  const { contacto, portada, sobreMi } = ajustes;

  // Una sección desactivada o sin contenido no se muestra ni aparece en el menú.
  const contenido = {
    trabajos: trabajos.length > 0 && <UltimosTrabajos trabajos={trabajos} />,
    eventos: eventos.length > 0 && <Eventos eventos={eventos} />,
    ofrezco: servicios.length > 0 && <Ofrezco servicios={servicios} whatsapp={contacto?.whatsapp} enlaces={new Map(catalogo.map((p) => [p.id, `/tienda/${p.slug}`]))} />,
    sobre_mi: sobreMi?.texto && <SobreElFotografo datos={sobreMi} />,
    contacto: contacto && <ContactoSeccion contacto={contacto} redes={redes} />,
  };
  const visibles = ajustes.secciones.filter((s) => s.activa && contenido[s.id]);

  return (
    <main>
      {contacto && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosNegocio(URL_PUBLICA, contacto, redes.map((r) => r.url)) }} />}
      <Portada
        fotos={carrete.map((f) => ({ id: f.id, src: urlImagen(f.image_path), alt: f.alt }))}
        titulo={portada?.titulo ?? "Fotos Akito"}
        nombre={portada?.nombre ?? ""}
        email={contacto?.email}
        enlaces={[
          { href: "/trabajos", texto: "Trabajos" }, { href: "/tienda", texto: "Tienda" }, { href: "/reservar", texto: "Reservar" }, { href: "/fotos", texto: "Mis fotos" },
          ...(visibles.some((s) => s.id === "contacto") ? [{ href: "#contacto", texto: "Contacto" }] : []),
        ]}
        verTrabajos={visibles.some((s) => s.id === "trabajos") ? "#trabajos" : "/trabajos"}
        reservar="/reservar"
      />
      {visibles.map((s) => (
        <Fragment key={s.id}>{contenido[s.id]}</Fragment>
      ))}
    </main>
  );
}
