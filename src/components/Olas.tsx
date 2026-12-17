/** Borde de olas en movimiento. Toma el color de `text-*`. */
export function Olas({ className = "" }: { className?: string }) {
  // Dos períodos iguales: al desplazarse la mitad, el ciclo no se nota.
  const ola = "M0 30 C150 0 300 60 600 30 S1050 0 1200 30 S1650 60 1800 30 S2250 0 2400 30 V60 H0 Z";
  return (
    <div aria-hidden="true" className={`pointer-events-none h-10 overflow-hidden ${className}`}>
      <svg viewBox="0 0 2400 60" preserveAspectRatio="none" className="marea-lenta absolute bottom-0 h-full w-[200%] opacity-40" fill="currentColor">
        <path d={ola} transform="translate(0 -8)" />
      </svg>
      <svg viewBox="0 0 2400 60" preserveAspectRatio="none" className="marea absolute bottom-0 h-3/4 w-[200%]" fill="currentColor">
        <path d={ola} />
      </svg>
    </div>
  );
}
