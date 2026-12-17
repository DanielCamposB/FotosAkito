import Image from "next/image";

/** Foto del producto, o su nombre sobre fondo oscuro si todavía no hay ninguna. */
export function Foto({ src, alt, nombre, sizes, priority }: { src?: string; alt?: string; nombre: string; sizes: string; priority?: boolean }) {
  return (
    <span className="fondo-mar relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl">
      {src ? (
        <Image src={src} alt={alt ?? nombre} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-500 group-hover:scale-110" />
      ) : (
        <span className="titulo-portada px-2 text-center text-xl md:text-3xl" aria-hidden="true">{nombre}</span>
      )}
    </span>
  );
}
