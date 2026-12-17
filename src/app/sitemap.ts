import type { MetadataRoute } from "next";
import { URL_PUBLICA } from "@/lib/sitio";
import { leerCatalogo } from "@/lib/tienda/leer";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productos = (await leerCatalogo()).map((p) => `/tienda/${p.slug}`);
  return ["", "/trabajos", "/tienda", "/reservar", ...productos].map((ruta) => ({ url: `${URL_PUBLICA}${ruta}` }));
}
