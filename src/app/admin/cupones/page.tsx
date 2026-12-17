import { PaginaColeccion } from "@/components/admin/PaginaColeccion";

export default async function Cupones({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  return (
    <PaginaColeccion coleccion="cupones" ruta="/admin/cupones" volver={{ href: "/admin", texto: "Volver al resumen" }} editar={(await searchParams).editar} />
  );
}
