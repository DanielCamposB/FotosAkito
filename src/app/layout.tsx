import type { Metadata } from "next";
import { Archivo, Spline_Sans_Mono, Young_Serif } from "next/font/google";
import { URL_PUBLICA } from "@/lib/sitio";
import { ScriptTema } from "@/components/ScriptTema";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const mono = Spline_Sans_Mono({ variable: "--font-spline-mono", subsets: ["latin"] });
const young = Young_Serif({ variable: "--font-young", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL(URL_PUBLICA),
  openGraph: { siteName: "Fotos Akito", locale: "es_CL", type: "website", images: "/logo.jpg" },
  title: { default: "Fotos Akito", template: "%s · Fotos Akito" },
  description: "Fotografía, impresión de fotos y recuerdos personalizados en Algarrobo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL" className={`${archivo.variable} ${mono.variable} ${young.variable}`} suppressHydrationWarning>
      <head>
        <ScriptTema />
      </head>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
