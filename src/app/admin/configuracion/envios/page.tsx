import { PaginaColeccion } from "@/components/admin/PaginaColeccion";

export default async function Envios({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  return (
    <PaginaColeccion coleccion="envios" ruta="/admin/configuracion/envios" volver={{ href: "/admin/configuracion", texto: "Volver a Configuración" }} editar={(await searchParams).editar} />
  );
}
