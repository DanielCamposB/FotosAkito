import type { Contacto } from "@/lib/contacto";

/** Datos del negocio para buscadores (schema.org), listos para un <script>. Solo lo que está en el panel. */
export function datosNegocio(url: string, contacto: Contacto, redes: string[]) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Fotos Akito",
    url,
    image: `${url}/logo.jpg`,
    telephone: contacto.whatsapp,
    email: contacto.email,
    address: { "@type": "PostalAddress", streetAddress: contacto.direccion, addressCountry: "CL" },
    // Solo perfiles web: WhatsApp ya va como teléfono.
    sameAs: redes.filter((r) => r.startsWith("https://") && !r.includes("wa.me")),
  }).replace(/</g, "\\u003c"); // un texto del panel no puede cerrar la etiqueta
}
