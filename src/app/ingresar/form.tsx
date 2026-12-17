"use client";

import { useActionState, useState } from "react";
import { IconEye, IconEyeOff, IconLoader2, IconLock, IconMail } from "@tabler/icons-react";
import { ingresar, type LoginState } from "./actions";

const icono = "pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-plata";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(ingresar, {});
  const [crear, setCrear] = useState(false);
  const [ver, setVer] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="modo" value={crear ? "crear" : "ingresar"} />

      <div role="group" aria-label="Qué quieres hacer" className="grid grid-cols-2 gap-1 rounded-full bg-fibra p-1">
        {[false, true].map((opcion) => (
          <button
            key={String(opcion)} type="button" aria-pressed={crear === opcion} onClick={() => setCrear(opcion)}
            className={`cursor-pointer rounded-full py-2 text-sm font-bold transition-colors ${crear === opcion ? "bg-mar text-white" : "text-plata hover:text-tinta"}`}
          >
            {opcion ? "Crear cuenta" : "Ingresar"}
          </button>
        ))}
      </div>

      <div>
        <h1 className="titulo text-3xl">{crear ? "Crea tu cuenta" : "¡Hola de nuevo!"}</h1>
        <p className="mt-1 text-sm text-plata">{crear ? "Para guardar tu carrito y ver tus pedidos." : "Ingresa con tu correo y contraseña."}</p>
      </div>

      <label className="flex flex-col gap-2 text-sm font-medium">
        Correo
        <span className="relative">
          <IconMail size={18} className={icono} />
          <input className="campo pl-11" name="email" type="email" autoComplete="username" placeholder="nombre@correo.cl" defaultValue={state.email} required />
        </span>
      </label>

      <div className="flex flex-col gap-2 text-sm font-medium">
        <label htmlFor="clave">{crear ? "Contraseña (mínimo 10 caracteres)" : "Contraseña"}</label>
        <span className="relative">
          <IconLock size={18} className={icono} />
          <input id="clave" className="campo px-11" name="password" type={ver ? "text" : "password"} autoComplete={crear ? "new-password" : "current-password"} required />
          <button
            type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label={ver ? "Ocultar contraseña" : "Ver contraseña"}
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-plata hover:text-tinta"
          >
            {ver ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        </span>
      </div>

      {state.error && <p role="alert" className="rounded-2xl border border-laboratorio px-4 py-3 text-sm text-laboratorio">{state.error}</p>}
      {state.aviso && <p role="status" className="rounded-2xl border border-borde px-4 py-3 text-sm">{state.aviso}</p>}

      <button className="boton inline-flex items-center justify-center gap-2" disabled={pending}>
        {pending && <IconLoader2 size={18} className="animate-spin" />}
        {pending ? "Un momento…" : crear ? "Crear cuenta" : "Ingresar"}
      </button>
    </form>
  );
}
