/** Cada vez que se cambia de página, el contenido entra con suavidad. */
export default function Transicion({ children }: { children: React.ReactNode }) {
  return <div className="entrar">{children}</div>;
}
