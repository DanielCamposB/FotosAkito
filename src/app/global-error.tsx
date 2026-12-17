"use client";

// Último recurso: se usa cuando falla el diseño base, así que no depende de sus estilos.
export default function FalloGeneral({ retry }: { retry: () => void }) {
  return (
    <html lang="es-CL">
      <body style={{ fontFamily: "sans-serif", padding: "3rem 1.5rem" }}>
        <h1>Algo falló</h1>
        <p>No pudimos cargar el sitio. Intenta de nuevo en un momento.</p>
        <button type="button" onClick={() => retry()}>Reintentar</button>
      </body>
    </html>
  );
}
