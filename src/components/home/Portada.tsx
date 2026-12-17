"use client";

import Image from "next/image";
import Link from "next/link";
import { Figtree } from "next/font/google";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CarritoBoton } from "@/components/carrito/Carrito";
import { BotonTema } from "@/components/Tema";
import { creditos } from "@/lib/creditos";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

export type FotoPortada = { id: string; src: string; alt: string };

type Props = {
  fotos: FotoPortada[];
  titulo: string;
  nombre: string;
  email?: string;
  enlaces: { href: string; texto: string }[];
  verTrabajos: string;
  reservar: string;
};

const hora = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Santiago" });
const cadaSegundo = (avisar: () => void) => {
  const reloj = setInterval(avisar, 1000);
  return () => clearInterval(reloj);
};

/** Hora de Algarrobo; vacía hasta que carga en el navegador. */
function Reloj() {
  const ahora = useSyncExternalStore(cadaSegundo, () => hora.format(new Date()), () => "");
  return <span className="tabular-nums">{ahora && `ALG ${ahora}`}</span>;
}

const enlace = "relative py-1 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:origin-left hover:after:scale-x-100";

/** Portada a pantalla completa: fotos que se alternan, nombre gigante y menú numerado. */
export function Portada({ fotos, titulo, nombre, email, enlaces, verTrabajos, reservar }: Props) {
  const [actual, setActual] = useState(0);
  const [menu, setMenu] = useState(false);
  const activa = actual < fotos.length ? actual : 0;
  const acento = activa === 0 ? "#f598f2" : "#fff";
  const credito = creditos[fotos[activa]?.src];

  // Cambia sola cada 7 segundos, salvo que la persona pida menos movimiento.
  useEffect(() => {
    if (fotos.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const reloj = setTimeout(() => setActual((activa + 1) % fotos.length), 7000);
    return () => clearTimeout(reloj);
  }, [activa, fotos.length]);

  const numerados = enlaces.map((e, i) => (
    <span key={e.href} className="flex items-start gap-1 whitespace-nowrap">
      <small className="text-[9px] leading-3">{String(i + 1).padStart(2, "0")} /</small>
      <Link href={e.href} onClick={() => setMenu(false)} className={enlace}>{e.texto}</Link>
    </span>
  ));

  return (
    <div className={`${figtree.className} relative flex h-dvh min-h-[640px] flex-col overflow-hidden bg-cuarto font-medium text-white`}>
      {fotos.map((f, i) => (
        <Image
          key={f.id} src={f.src} alt={i === activa ? f.alt : ""} fill sizes="100vw" priority={i === 0}
          className={`object-cover transition-[opacity,scale] duration-[1200ms,8000ms] ease-out motion-reduce:scale-100 ${i === activa ? "scale-110 opacity-100" : "scale-100 opacity-0"}`}
        />
      ))}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-black/60 via-black/15 to-black/75" />

      <header className="relative z-20 mx-auto w-full max-w-[1340px] px-5 py-6 lg:py-8">
        <div className="flex items-start justify-between gap-4 text-xs uppercase">
          <nav aria-label="Principal" className="hidden gap-5 lg:flex">{numerados}</nav>
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="menu-portada" className="cursor-pointer py-2 uppercase lg:hidden">
            {menu ? "Cerrar" : "Menú"}
          </button>
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-end gap-1 py-2 max-sm:hidden">
              {email && <a href={`mailto:${email}`}>{email}</a>}
              <Reloj />
            </div>
            <CarritoBoton />
            <BotonTema />
          </div>
        </div>
        <div id="menu-portada" className={`grid transition-[grid-template-rows,visibility] duration-500 lg:hidden ${menu ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
          <nav aria-label="Menú" className="flex flex-col gap-3 overflow-hidden text-2xl uppercase">
            <div className="h-2 shrink-0" />
            {numerados}
          </nav>
        </div>
      </header>

      <div className="relative z-10 mx-auto mt-auto flex w-full max-w-[1340px] flex-col gap-8 px-5 pb-10 lg:gap-[min(150px,14vh)] lg:pb-14">
        <div className={`flex flex-col gap-6 text-xs uppercase sm:flex-row sm:items-center sm:justify-between ${menu ? "max-lg:hidden" : ""}`}>
          {fotos.length > 1 ? (
            <div className="flex flex-col items-start gap-1">
              {fotos.map((f, i) => (
                <button
                  key={f.id} type="button" onClick={() => setActual(i)} aria-pressed={i === activa}
                  className={`cursor-pointer py-0.5 text-left uppercase transition hover:translate-x-1 ${i === activa ? "opacity-100" : "opacity-60 hover:opacity-85"}`}
                >
                  {String(i + 1).padStart(2, "0")} / {f.alt || "Foto"}
                </button>
              ))}
            </div>
          ) : <span />}
          <p className="flex items-center gap-3">
            <span aria-hidden="true" className="size-[7px] rounded-full motion-safe:animate-pulse" style={{ background: acento, boxShadow: `0 0 16px ${acento}` }} />
            Reserva tu fecha
          </p>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:gap-10">
          <h1 className="entrar flex-[2] text-[clamp(64px,17vw,200px)] leading-[0.81] font-medium tracking-[-0.03em] uppercase">
            <span className="sr-only">Fotos </span>Akito<span className="transition-colors" style={{ color: acento }}>.</span>
          </h1>
          <div className="entrar-lento flex flex-1 flex-col items-start gap-6 text-base leading-6">
            <p>{titulo.replace(/\s+/g, " ")}. Fotografía en Algarrobo: eventos, impresiones y recuerdos personalizados.</p>
            {nombre && <p className="font-mono text-xs">{nombre}</p>}
            <div className="flex flex-wrap gap-3">
              {[[reservar, "reservar sesión"], [verTrabajos, "ver trabajos"]].map(([href, texto]) => (
                <Link key={texto} href={href} className="relative isolate overflow-hidden border border-white px-5 py-3.5 text-xs transition-colors before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:bg-[#f598f2] before:transition-transform before:duration-300 hover:border-[#f598f2] hover:text-black hover:before:translate-y-0">
                  {texto}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {credito && (
          <p className="absolute right-5 bottom-2 text-[10px] opacity-75">
            Foto: <a href={credito.fuente} target="_blank" rel="noopener noreferrer" className="underline">{credito.autor}, {credito.licencia}</a>
          </p>
        )}
      </div>
    </div>
  );
}
