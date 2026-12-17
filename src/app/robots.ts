import type { MetadataRoute } from "next";
import { URL_PUBLICA } from "@/lib/sitio";

// Las páginas privadas además llevan noindex.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cuenta"] },
    sitemap: `${URL_PUBLICA}/sitemap.xml`,
  };
}
