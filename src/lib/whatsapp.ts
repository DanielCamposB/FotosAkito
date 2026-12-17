export function enlaceWhatsapp(numero: string | undefined, mensaje: string) {
  return numero ? `https://wa.me/${numero.replace(/^\+/, "")}?text=${encodeURIComponent(mensaje)}` : "#contacto";
}
