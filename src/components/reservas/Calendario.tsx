import { casillas, nombreMes } from "@/lib/calendario";

/** Grilla de un mes. Quien la usa decide qué va en cada día. */
export function Calendario({ mes, dia }: { mes: string; dia: (fecha: string) => React.ReactNode }) {
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs text-plata" aria-hidden>
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <ul aria-label={nombreMes(mes)} className="mt-1 grid grid-cols-7 gap-1">
        {casillas(mes).map((fecha, i) => <li key={fecha ?? `hueco-${i}`}>{fecha && dia(fecha)}</li>)}
      </ul>
    </div>
  );
}
