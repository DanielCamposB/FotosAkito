"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import TiltedCard from "@/components/reactbits/TiltedCard";

export type Pieza = { id: string; src: string; titulo: string; categoria: string };

/** Grilla de trabajos (React Bits TiltedCard) con visor a pantalla completa. */
export function Galeria({ piezas }: { piezas: Pieza[] }) {
  const visor = useRef<HTMLDialogElement>(null);
  const [indice, setIndice] = useState(0);
  const actual = piezas[indice] ?? piezas[0];
  const saltar = (paso: number) => setIndice((i) => (i + paso + piezas.length) % piezas.length);
  const boton = "boton-borde";

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6">
        {piezas.map((pieza, i) => (
          <li key={pieza.id} className="revelar md:[&:nth-child(3n+2)]:mt-12">
            <TiltedCard
              captionText={`Ampliar: ${pieza.titulo}`}
              containerHeight="auto"
              imageHeight="100%"
              imageWidth="100%"
              style={{ aspectRatio: "4 / 5" }}
              radius={18}
              rotateAmplitude={7}
              scaleOnHover={1.02}
              glare={0.2}
              shadow={0.25}
              parallax={0}
              intro={false}
              gyroscope={false}
              showTooltip={false}
              onClick={() => {
                setIndice(i);
                visor.current?.showModal();
              }}
            >
              <Image src={pieza.src} alt={pieza.titulo} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover" />
            </TiltedCard>
            <p className="mt-3 font-semibold">{pieza.titulo}</p>
            {pieza.categoria && <p className="font-mono text-xs text-plata">{pieza.categoria}</p>}
          </li>
        ))}
      </ul>
      {actual && (
        <dialog
          ref={visor}
          aria-label={actual.titulo}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") saltar(1);
            if (e.key === "ArrowLeft") saltar(-1);
          }}
          className="m-0 h-dvh max-h-none w-screen max-w-none bg-cuarto p-4 text-espuma backdrop:bg-cuarto"
        >
          <div className="flex h-full flex-col gap-3">
            <div className="relative flex-1">
              <Image src={actual.src} alt={actual.titulo} fill sizes="100vw" className="object-contain" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <p className="w-full text-center text-sm">{actual.titulo}</p>
              <button type="button" className={boton} onClick={() => saltar(-1)}>Anterior</button>
              <button type="button" className={boton} onClick={() => visor.current?.close()}>Cerrar</button>
              <button type="button" className={boton} onClick={() => saltar(1)}>Siguiente</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
