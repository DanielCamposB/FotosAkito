import { formatoCLP } from "@/lib/dinero";

type Props = { subtotal: number; descuento: number; envio: number; total: number; conEnvio?: boolean };

export function Totales({ subtotal, descuento, envio, total, conEnvio }: Props) {
  const filas = [
    ["Subtotal", formatoCLP(subtotal)],
    ...(descuento ? [["Descuento", `-${formatoCLP(descuento)}`]] : []),
    ...(conEnvio ? [["Envío", formatoCLP(envio)]] : []),
  ];
  return (
    <dl className="border-t border-tinta pt-3 font-mono text-sm">
      {filas.map(([nombre, valor]) => (
        <div key={nombre} className="flex justify-between py-1"><dt>{nombre}</dt><dd>{valor}</dd></div>
      ))}
      <div className="flex justify-between py-1 text-base font-bold"><dt>Total</dt><dd>{formatoCLP(total)}</dd></div>
    </dl>
  );
}
