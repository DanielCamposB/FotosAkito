"use client";

import { useActionState } from "react";
import { guardarContacto, type ContactoState } from "./actions";

const campos = [
  ["whatsapp", "WhatsApp", "tel"],
  ["email", "Correo de contacto", "email"],
  ["direccion", "Dirección", "text"],
] as const;

export function ContactoForm({ inicial }: { inicial: Record<string, string> }) {
  const [state, action, pending] = useActionState<ContactoState, FormData>(guardarContacto, {});
  const valores = state.valores ?? inicial;
  return (
    <form action={action} className="flex max-w-lg flex-col gap-4">
      {campos.map(([name, label, type]) => (
        <label key={name} className="flex flex-col gap-2 text-sm font-medium">
          {label}
          <input className="campo" name={name} type={type} defaultValue={valores[name] ?? ""} />
          {state.errores?.[name] && <span className="text-laboratorio">{state.errores[name]}</span>}
        </label>
      ))}
      <button className="boton self-start" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</button>
      <p role="status" className="text-sm">
        {state.ok && "Cambios guardados."}
        {state.error && <span className="text-laboratorio">{state.error}</span>}
      </p>
    </form>
  );
}
