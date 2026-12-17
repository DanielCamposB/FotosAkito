import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";
import { Olas } from "@/components/Olas";
import { BotonTema } from "@/components/Tema";
import { salir } from "./actions";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default async function Ingresar({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams;
  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <aside className="fondo-mar relative hidden flex-col items-center justify-center gap-6 overflow-hidden p-10 text-center md:flex">
        <Image src="/logo.jpg" alt="" width={472} height={413} className="entrar w-72 mix-blend-screen invert contrast-125" priority />
        <p className="titulo entrar-lento text-3xl">Fotografía en Algarrobo</p>
        <Olas className="absolute inset-x-0 bottom-0 text-ola/40" />
      </aside>

      <div className="flex flex-col px-5 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="boton-borde boton-chico inline-flex items-center gap-1.5">
            <IconArrowLeft size={16} /> Volver al sitio
          </Link>
          <BotonTema />
        </div>
        <div className="entrar m-auto flex w-full max-w-md flex-col gap-6 py-8">
          <Image src="/logo.jpg" alt="Fotos Akito" width={472} height={413} className="mx-auto w-40 mix-blend-multiply brightness-105 contrast-125 md:hidden dark:mix-blend-screen dark:invert" priority />
          {motivo === "sin-permiso" && (
            <form action={salir} className="flex flex-col items-start gap-2">
              <p role="alert" className="text-sm text-laboratorio">Esta cuenta no tiene permiso de administrador.</p>
              <button className="boton-borde boton-chico">Cerrar esa sesión</button>
            </form>
          )}
          <div className="tarjeta p-6 sm:p-8">
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
