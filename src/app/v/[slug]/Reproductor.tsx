"use client";

import { useRef, useState } from "react";
import { contarVista } from "./actions";

export function Reproductor({ slug, titulo, src, archivo }: { slug: string; titulo: string; src: string; archivo: boolean }) {
  const contada = useRef(false);
  const [abierto, setAbierto] = useState(false);
  const contar = () => {
    if (contada.current) return;
    contada.current = true;
    contarVista(slug);
  };

  if (archivo) {
    return <video src={src} controls playsInline preload="metadata" onPlay={contar} className="max-h-[75dvh] w-full max-w-3xl bg-black" />;
  }
  return (
    <div className="aspect-video w-full max-w-3xl bg-black">
      {abierto ? (
        <iframe src={src} title={titulo} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full border-0" />
      ) : (
        // El reproductor externo se carga recién al tocar: así se cuenta la reproducción.
        <button type="button" className="size-full cursor-pointer text-lg font-semibold underline" onClick={() => { contar(); setAbierto(true); }}>
          Reproducir video
        </button>
      )}
    </div>
  );
}
