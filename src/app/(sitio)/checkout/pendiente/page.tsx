import type { Metadata } from "next";
import { Resultado } from "@/components/carrito/Resultado";

export const metadata: Metadata = { title: "Pago en revisión", robots: { index: false } };

export default function Pendiente() {
  return (
    <Resultado titulo="Estamos revisando tu pago">
      <p>No pudimos confirmar el resultado con Webpay. No vuelvas a pagar todavía: te avisaremos apenas lo verifiquemos.</p>
    </Resultado>
  );
}
