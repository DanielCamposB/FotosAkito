"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { crearPedido, type DatosPedido } from "@/lib/carrito/acciones";
import { useCotizacion } from "@/lib/carrito/useCotizacion";
import { formatoCLP } from "@/lib/dinero";
import { Items } from "./Items";
import { irAPagar } from "./Pago";
import { Totales } from "./Totales";

type Props = {
  zonas: { id: string; comuna: string; cost: number; is_test_price: boolean }[];
  direccionRetiro: string;
  inicial: { nombre: string; email: string; telefono: string };
};

const pasos = ["Datos", "Entrega", "Resumen", "Pago"];
const etiqueta = "flex flex-col gap-2 text-sm font-medium";

export function Checkout({ zonas, direccionRetiro, inicial }: Props) {
  const [paso, setPaso] = useState(0);
  const [datos, setDatos] = useState({ ...inicial, entrega: "retiro" as "retiro" | "envio", zonaId: "", direccion: "", notas: "", codigo: "" });
  const [cupon, setCupon] = useState("");
  const [fallo, setFallo] = useState<{ error: string; errores?: Record<string, string> }>();
  const [enviando, iniciar] = useTransition();
  const { lineas, cotizacion, cargando } = useCotizacion({ codigo: datos.codigo, entrega: datos.entrega, zonaId: datos.zonaId });

  if (lineas.length === 0) {
    return <p className="text-plata">Tu carrito está vacío. <Link href="/tienda" className="underline">Ir a la tienda</Link></p>;
  }

  const poner = (cambios: Partial<typeof datos>) => setDatos((d) => ({ ...d, ...cambios }));
  const campo = (name: "nombre" | "email" | "telefono" | "direccion", texto: string, type: string, autoComplete: string) => (
    <label className={etiqueta}>
      {texto}
      <input className="campo" name={name} type={type} autoComplete={autoComplete} required value={datos[name]} onChange={(e) => poner({ [name]: e.target.value })} />
      {fallo?.errores?.[name] && <span className="text-laboratorio">{fallo.errores[name]}</span>}
    </label>
  );
  const conErrores = cotizacion?.items.some((i) => i.error);

  const pagar = () =>
    iniciar(async () => {
      setFallo(undefined);
      const r = await crearPedido(lineas, { ...datos, totalVisto: cotizacion!.total } satisfies DatosPedido);
      if ("url" in r) irAPagar(r.url, r.token);
      else {
        setFallo(r);
        if (r.errores) setPaso(r.errores.zonaId || r.errores.direccion ? 1 : 0);
      }
    });

  return (
    <div className="max-w-xl">
      <ol className="mb-8 flex gap-4 overflow-x-auto font-mono text-xs">
        {pasos.map((p, i) => (
          <li key={p} aria-current={i === paso ? "step" : undefined} className={i === paso ? "border-b-2 border-tinta pb-1 font-bold" : "text-plata"}>
            {i + 1}. {p}
          </li>
        ))}
      </ol>

      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (paso < 3) setPaso(paso + 1);
          else pagar();
        }}
      >
        {paso === 0 && (
          <>
            {campo("nombre", "Nombre y apellido", "text", "name")}
            {campo("email", "Correo", "email", "email")}
            {campo("telefono", "Teléfono", "tel", "tel")}
            <p className="text-sm text-plata">Puedes comprar sin cuenta. <Link href="/ingresar" className="underline">Ingresar o crear una</Link></p>
          </>
        )}

        {paso === 1 && cotizacion?.sinEntrega && <p>Tu compra no necesita envío. Continúa al resumen.</p>}
        {paso === 1 && !cotizacion?.sinEntrega && (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">¿Cómo lo recibes?</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="entrega" className="accent-tinta" checked={datos.entrega === "retiro"} onChange={() => poner({ entrega: "retiro" })} />
                Retiro gratis en {direccionRetiro}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="entrega" className="accent-tinta" disabled={!zonas.length} checked={datos.entrega === "envio"} onChange={() => poner({ entrega: "envio" })} />
                Envío a domicilio
              </label>
            </fieldset>
            {datos.entrega === "envio" && (
              <>
                <label className={etiqueta}>
                  Comuna
                  <select className="campo" required value={datos.zonaId} onChange={(e) => poner({ zonaId: e.target.value })}>
                    <option value="">Elegir…</option>
                    {zonas.map((z) => (
                      <option key={z.id} value={z.id}>{z.comuna}: {formatoCLP(z.cost)}{z.is_test_price ? " (precio de prueba)" : ""}</option>
                    ))}
                  </select>
                  {fallo?.errores?.zonaId && <span className="text-laboratorio">{fallo.errores.zonaId}</span>}
                </label>
                {campo("direccion", "Dirección", "text", "street-address")}
              </>
            )}
          </>
        )}

        {paso === 2 && (
          <>
            {cotizacion && <Items items={cotizacion.items} />}
            <div className="flex items-end gap-2">
              <label className={`${etiqueta} flex-1`}>
                Cupón (opcional)
                <input className="campo" maxLength={30} value={cupon} onChange={(e) => setCupon(e.target.value)} />
              </label>
              <button type="button" className="boton" onClick={() => poner({ codigo: cupon })}>Aplicar</button>
            </div>
            {cotizacion?.errorCupon && <p role="alert" className="text-sm text-laboratorio">{cotizacion.errorCupon}</p>}
            {cotizacion?.cupon && <p role="status" className="text-sm">Cupón {cotizacion.cupon} aplicado.</p>}
            <label className={etiqueta}>
              Comentarios del pedido (opcional)
              <textarea className="campo" rows={3} maxLength={1000} value={datos.notas} onChange={(e) => poner({ notas: e.target.value })} />
            </label>
          </>
        )}

        {paso === 3 && (
          <p>
            Pagarás con Webpay Plus. Te llevaremos al sitio de Transbank y volverás aquí al terminar.
            <span className="mt-2 block text-sm text-plata">{datos.nombre} · {datos.email}</span>
          </p>
        )}

        {cotizacion && paso >= 1 && <Totales {...cotizacion} conEnvio={datos.entrega === "envio" && !cotizacion.sinEntrega} />}
        {conErrores && <p role="alert" className="text-sm text-laboratorio">Revisa tu <Link href="/carrito" className="underline">carrito</Link> antes de pagar.</p>}
        {fallo && <p role="alert" className="text-sm text-laboratorio">{fallo.error}</p>}

        <div className="flex gap-3">
          {paso > 0 && <button type="button" className="boton-borde" onClick={() => setPaso(paso - 1)}>Volver</button>}
          <button className="boton" disabled={enviando || cargando || !cotizacion || conErrores}>
            {paso < 3 ? "Continuar" : enviando ? "Conectando…" : `Pagar ${formatoCLP(cotizacion?.total ?? 0)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
