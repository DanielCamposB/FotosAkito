import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321";

// Sin cacheComponents: el panel depende de la sesión en cada solicitud.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      new URL(`${supabaseUrl}/storage/v1/object/public/**`),
      // Fotos de muestra del seed. Quitar cuando estén las fotos reales.
      new URL("https://picsum.photos/**"),
      new URL("https://fastly.picsum.photos/**"),
    ],
    // Next bloquea optimizar imágenes de IP locales; solo se permite con Supabase en tu computador.
    dangerouslyAllowLocalIP: /^http:\/\/(127\.0\.0\.1|localhost)/.test(supabaseUrl),
  },
  // Las fotos llegan ya recortadas y comprimidas desde el navegador.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
