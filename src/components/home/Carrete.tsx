"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export type FotoCarrete = { id: string; src: string; alt: string };

/** Carrete 3D de la portada: gira solo, se arrastra y se mueve con los botones. */
export function Carrete({ fotos, children }: { fotos: FotoCarrete[]; children: React.ReactNode }) {
  const ring = useRef<HTMLDivElement>(null);
  const girar = useRef<(pasos: number) => void>(() => {});

  // Con pocas fotos se repiten para cerrar el cilindro.
  const cartas = Array.from(
    { length: fotos.length * Math.ceil(8 / Math.max(1, fotos.length)) },
    (_, i) => fotos[i % fotos.length],
  );
  const total = cartas.length;

  useEffect(() => {
    const el = ring.current;
    const escena = el?.closest<HTMLElement>("[data-escena]");
    if (!el || !escena || total === 0) return;

    const figuras = [...el.children] as HTMLElement[];
    const paso = 360 / total;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let radio = 0;
    let angulo = 0;
    let velocidad = 0;
    let arrastre: number | null = null;
    let cuadro = 0;

    const dibujar = () => {
      el.style.transform = `translateZ(${-radio}px) rotateY(${angulo}deg)`;
      figuras.forEach((f, i) => {
        const frente = (Math.cos(((i * paso + angulo) * Math.PI) / 180) + 1) / 2;
        f.style.opacity = String(0.2 + frente * 0.8);
      });
    };
    const medir = () => {
      radio = (el.offsetWidth / 2 / Math.tan(Math.PI / total)) * 1.12;
      figuras.forEach((f, i) => (f.style.transform = `rotateY(${i * paso}deg) translateZ(${radio}px)`));
      dibujar();
    };
    const animar = () => {
      if (arrastre === null) {
        angulo += velocidad + 0.12;
        velocidad *= 0.94;
        dibujar();
      }
      cuadro = requestAnimationFrame(animar);
    };

    const tomar = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("button,a")) arrastre = e.clientX;
    };
    const soltar = () => (arrastre = null);
    const mover = (e: PointerEvent) => {
      if (arrastre === null) return;
      velocidad = (e.clientX - arrastre) * 0.25;
      angulo += velocidad;
      arrastre = e.clientX;
      dibujar();
    };
    girar.current = (pasos) => {
      angulo += pasos * paso;
      velocidad = 0;
      dibujar();
    };

    escena.addEventListener("pointerdown", tomar);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    window.addEventListener("pointermove", mover);
    const tamano = new ResizeObserver(medir);
    tamano.observe(el);
    // Fuera de pantalla no se anima.
    const visible = new IntersectionObserver(([entrada]) => {
      cancelAnimationFrame(cuadro);
      if (entrada.isIntersecting && !quieto) animar();
    });
    visible.observe(escena);

    return () => {
      cancelAnimationFrame(cuadro);
      tamano.disconnect();
      visible.disconnect();
      escena.removeEventListener("pointerdown", tomar);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      window.removeEventListener("pointermove", mover);
    };
  }, [total]);

  const flecha = "grid size-12 cursor-pointer place-items-center rounded-full border border-espuma bg-cuarto/70 text-lg transition hover:scale-110 hover:bg-coral";

  return (
    <div
      data-escena
      className={`relative h-dvh min-h-[600px] touch-pan-y overflow-hidden fondo-mar select-none ${fotos.length > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      {children}
      {fotos.length > 1 && (
        <>
          <div className="absolute top-[61%] left-1/2 [perspective:1100px]">
            <div
              ref={ring}
              className="relative h-[calc(var(--w)*1.3)] w-[var(--w)] -translate-x-1/2 -translate-y-1/2 [--w:clamp(150px,21vw,300px)] [transform-style:preserve-3d]"
            >
              {cartas.map((foto, i) => (
                <figure key={`${foto.id}-${i}`} className="absolute inset-0 overflow-hidden rounded-2xl bg-cuarto" aria-hidden={i >= fotos.length}>
                  <Image src={foto.src} alt={foto.alt} fill sizes="(max-width: 700px) 150px, 300px" loading="eager" draggable={false} className="pointer-events-none object-cover" />
                </figure>
              ))}
            </div>
          </div>
          <div className="absolute top-[61%] right-4 left-4 z-10 flex -translate-y-1/2 justify-between md:right-8 md:left-8">
            <button type="button" className={flecha} aria-label="Foto anterior" onClick={() => girar.current(1)}>←</button>
            <button type="button" className={flecha} aria-label="Foto siguiente" onClick={() => girar.current(-1)}>→</button>
          </div>
        </>
      )}
      {fotos.length === 1 && (
        <div className="absolute top-[61%] left-1/2 h-[42%] w-[min(80vw,420px)] -translate-x-1/2 -translate-y-1/2">
          <Image src={fotos[0].src} alt={fotos[0].alt} fill sizes="420px" priority className="rounded-2xl object-cover" />
        </div>
      )}
    </div>
  );
}
