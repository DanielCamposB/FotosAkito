import Link from "next/link";

export default function NoDisponible() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-cuarto px-4 text-center text-espuma">
      <h1 className="titulo text-3xl">Este video no está disponible</h1>
      <p>Si tienes un código impreso, escríbenos a Fotos Akito.</p>
      <Link href="/" className="underline">Ir al inicio</Link>
    </main>
  );
}
