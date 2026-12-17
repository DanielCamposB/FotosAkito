// Meses en formato "AAAA-MM". Todo en UTC para que las fechas no se corran.
const nombre = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" });

export const nombreMes = (mes: string) => nombre.format(new Date(`${mes}-01T00:00:00Z`));

export function sumarMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Casillas del mes partiendo en lunes; `null` es un hueco antes del día 1. */
export function casillas(mes: string): (string | null)[] {
  const [a, m] = mes.split("-").map(Number);
  const huecos = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return [
    ...Array<null>(huecos).fill(null),
    ...Array.from({ length: dias }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`),
  ];
}
