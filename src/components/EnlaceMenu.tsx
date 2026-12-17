import Link from "next/link";
import {
  IconCalendarEvent, IconCalendarPlus, IconCamera, IconHome, IconLink, IconMessageCircle, IconPhotoHeart, IconShoppingBag, IconSparkles, IconUser,
} from "@tabler/icons-react";

const iconos: Record<string, typeof IconLink> = {
  "/": IconHome, "/tienda": IconShoppingBag, "/fotos": IconPhotoHeart, "/trabajos": IconCamera, "/reservar": IconCalendarPlus,
  "#trabajos": IconCamera, "#eventos": IconCalendarEvent, "#ofrezco": IconSparkles, "#sobre_mi": IconUser, "#contacto": IconMessageCircle,
};

/** Enlace del menú como icono, con su nombre al pasar el mouse. */
export function EnlaceMenu({ href, texto, className = "" }: { href: string; texto: string; className?: string }) {
  const Icono = iconos[href] ?? IconLink;
  return (
    <Link href={href} aria-label={texto} data-nombre={texto} className={`icono-nav con-nombre ${className}`}>
      <Icono size={22} aria-hidden="true" />
    </Link>
  );
}
