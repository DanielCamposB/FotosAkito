"use client";

import { useActionState } from "react";
import { entrarAlbum } from "@/app/(sitio)/fotos/actions";

export function Entrar() {
  const [estado, accion, enviando] = useActionState(entrarAlbum, {});
  return (
    <form action={accion} className="flex w-full max-w-sm flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Clave del álbum
        <input className="campo font-mono text-lg tracking-widest text-tinta uppercase" name="clave" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required />
      </label>
      {estado.error && <p role="alert" className="text-sm font-semibold">{estado.error}</p>}
      <button className="boton" disabled={enviando}>
        {enviando ? "Revisando…" : "Ver mis fotos"}
      </button>
    </form>
  );
}
