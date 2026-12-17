"use client";

import { useEffect, useState, useTransition } from "react";
import { reintentarPago } from "@/lib/carrito/acciones";
import { guardarLineas } from "@/lib/carrito/store";
import { irAPagar } from "./Pago";

export function VaciarCarrito() {
  useEffect(() => guardarLineas([]), []);
  return null;
}

export function PagarAhora({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [enviando, iniciar] = useTransition();
  return (
    <div>
      <button
        type="button" className="boton" disabled={enviando}
        onClick={() => iniciar(async () => {
          const r = await reintentarPago(token);
          if ("url" in r) irAPagar(r.url, r.token);
          else setError(r.error);
        })}
      >
        {enviando ? "Conectando…" : "Pagar ahora"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-laboratorio">{error}</p>}
    </div>
  );
}
