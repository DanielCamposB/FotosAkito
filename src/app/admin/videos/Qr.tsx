/* eslint-disable @next/next/no-img-element -- vista previa de un SVG generado en el navegador */
"use client";

import { useState, useTransition } from "react";
import { colorLegible, svgQr, type OpcionesQr } from "@/lib/video/qr";
import { guardarQr } from "./actions";

const LADO = 1200;

function descargar(nombre: string, archivo: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function logoChico(archivo: File) {
  const foto = await createImageBitmap(archivo);
  const escala = Math.min(1, 300 / Math.max(foto.width, foto.height));
  const lienzo = document.createElement("canvas");
  // Cuadrado con el logo centrado, sin deformarlo.
  lienzo.width = lienzo.height = Math.round(Math.max(foto.width, foto.height) * escala);
  const [w, h] = [foto.width * escala, foto.height * escala];
  lienzo.getContext("2d")!.drawImage(foto, (lienzo.width - w) / 2, (lienzo.height - h) / 2, w, h);
  foto.close();
  return lienzo.toDataURL("image/png");
}

export function Qr({ id, slug, url, inicial }: { id: string; slug: string; url: string; inicial: OpcionesQr }) {
  const [opciones, setOpciones] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const svg = svgQr(url, opciones, LADO);
  const fuente = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  function cambiar(cambio: Partial<OpcionesQr>) {
    setAviso("");
    setOpciones((o) => ({ ...o, ...cambio }));
  }

  async function png() {
    const imagen = new Image();
    imagen.src = fuente;
    await imagen.decode();
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = LADO;
    lienzo.getContext("2d")!.drawImage(imagen, 0, 0, LADO, LADO);
    lienzo.toBlob((b) => b && descargar(`qr-${slug}.png`, b), "image/png");
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6 sm:flex-row">
      <img src={fuente} alt={`Código QR de ${url}`} className="size-60 shrink-0 border border-borde" />
      <div className="flex flex-col items-start gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="color" value={opciones.oscuro} onChange={(e) => cambiar({ oscuro: e.target.value })} /> Color del código
        </label>
        <label className="flex items-center gap-2">
          <input type="color" value={opciones.claro} onChange={(e) => cambiar({ claro: e.target.value })} /> Color del fondo
        </label>
        <label className="flex flex-col gap-2 font-medium">
          Logo al centro (opcional)
          <input
            type="file" accept="image/png,image/jpeg,image/webp" className="campo"
            onChange={async (e) => {
              const campo = e.target;
              const archivo = campo.files?.[0];
              if (!archivo) return;
              try {
                cambiar({ logo: await logoChico(archivo) });
              } catch {
                setAviso("No se pudo leer esa imagen.");
              }
              campo.value = "";
            }}
          />
        </label>
        {opciones.logo && <button type="button" className="boton-borde boton-chico" onClick={() => cambiar({ logo: undefined })}>Quitar el logo</button>}
        {!colorLegible(opciones) && <p role="alert" className="text-laboratorio">Con estos colores muchos teléfonos no lo leerán. Usa el código oscuro sobre un fondo claro.</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="boton" onClick={png}>Descargar PNG</button>
          <button type="button" className="boton" onClick={() => descargar(`qr-${slug}.svg`, new Blob([svg], { type: "image/svg+xml" }))}>Descargar SVG</button>
        </div>
        <button
          type="button" className="boton-borde boton-chico" disabled={guardando}
          onClick={() => empezar(async () => setAviso((await guardarQr(id, opciones)) ? "Diseño guardado." : "No se pudo guardar."))}
        >
          Guardar este diseño
        </button>
        <p role="status">{aviso}</p>
      </div>
    </div>
  );
}
