import { IconBrandFacebook, IconBrandInstagram, IconBrandTiktok, IconBrandWhatsapp, IconBrandYoutube, IconWorld, type IconProps } from "@tabler/icons-react";

const marcas = { instagram: IconBrandInstagram, facebook: IconBrandFacebook, tiktok: IconBrandTiktok, youtube: IconBrandYoutube, whatsapp: IconBrandWhatsapp };

/** Icono de la red según su nombre; un mundo si no la conocemos. */
export function IconoRed({ nombre, ...props }: { nombre: string } & IconProps) {
  const Icono = marcas[nombre.trim().toLowerCase() as keyof typeof marcas] ?? IconWorld;
  return <Icono aria-hidden="true" {...props} />;
}
