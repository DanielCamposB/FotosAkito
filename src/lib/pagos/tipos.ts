export type ResultadoPago = { aprobado: boolean; monto: number; detalle: Record<string, unknown> };

/** Para sumar otra pasarela (p. ej. Mercado Pago) se implementa esta interfaz. */
export interface Pasarela {
  nombre: string;
  /** Devuelve a dónde enviar al comprador y el identificador del pago. */
  crear(datos: { ordenCompra: string; sesion: string; monto: number; retorno: string }): Promise<{ token: string; url: string }>;
  /** Confirma el pago al volver de la pasarela. Solo sirve una vez. */
  confirmar(token: string): Promise<ResultadoPago>;
  /** Consulta sin modificar. */
  consultar(token: string): Promise<ResultadoPago>;
}
