import "server-only";
import type { Pasarela, ResultadoPago } from "./tipos";

// Credenciales PÚBLICAS de integración que Transbank publica para pruebas. No son secretas.
const PRUEBA = { comercio: "597055555532", llave: "579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C" };

function configuracion() {
  const produccion = process.env.WEBPAY_ENV === "produccion";
  const comercio = process.env.WEBPAY_COMMERCE_CODE || (produccion ? "" : PRUEBA.comercio);
  const llave = process.env.WEBPAY_API_KEY || (produccion ? "" : PRUEBA.llave);
  if (!comercio || !llave) throw new Error("Faltan las credenciales de Webpay para producción.");
  const host = produccion ? "https://webpay3g.transbank.cl" : "https://webpay3gint.transbank.cl";
  return { comercio, llave, base: `${host}/rswebpaytransaction/api/webpay/v1.2/transactions` };
}

async function llamar(metodo: "GET" | "POST" | "PUT", ruta: string, cuerpo?: unknown) {
  const { comercio, llave, base } = configuracion();
  const res = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { "Tbk-Api-Key-Id": comercio, "Tbk-Api-Key-Secret": llave, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Webpay respondió ${res.status}`);
  return res.json();
}

function resultado(r: Record<string, unknown>): ResultadoPago {
  return {
    aprobado: r.status === "AUTHORIZED" && r.response_code === 0,
    monto: Number(r.amount),
    detalle: r,
  };
}

export const webpay: Pasarela = {
  nombre: "webpay",
  async crear({ ordenCompra, sesion, monto, retorno }) {
    const r = await llamar("POST", "", { buy_order: ordenCompra, session_id: sesion, amount: monto, return_url: retorno });
    return { token: r.token, url: r.url };
  },
  confirmar: async (token) => resultado(await llamar("PUT", `/${encodeURIComponent(token)}`)),
  consultar: async (token) => resultado(await llamar("GET", `/${encodeURIComponent(token)}`)),
};
