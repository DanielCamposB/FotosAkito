// Se muestra al instante al cambiar de módulo, mientras la página lee la base.
export default function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="flex max-w-5xl flex-col gap-6 motion-safe:animate-pulse">
      <div className="h-9 w-48 rounded-lg bg-borde" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-borde" />
        <div className="h-64 rounded-2xl bg-borde" />
      </div>
    </div>
  );
}
