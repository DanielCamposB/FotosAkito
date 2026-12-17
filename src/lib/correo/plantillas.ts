import { formatoCLP } from "@/lib/dinero";
import { describirReserva } from "@/lib/fechas";
import { estados, sinEntrega, type Pedido } from "@/lib/pedidos/estados";

/** Los datos los escribe el cliente: siempre se escapan antes de ponerlos en el HTML. */
export const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const marco = (cuerpo: string) => `<div style="font-family:Arial,sans-serif;color:#121212;max-width:560px">${cuerpo}<p style="color:#63635f">Fotos Akito</p></div>`;

const detalle = (p: Pedido) => `<ul>${p.order_items
  .map((i) => `<li>${i.quantity} × ${escapar(i.product_name)} (${escapar(i.variant_name)}): ${formatoCLP(i.unit_price * i.quantity)}${i.options.foto ? ` · ${escapar(i.options.foto)}` : ""}${i.options.fecha ? `<br>${escapar(describirReserva(i.options))}` : ""}</li>`)
  .join("")}</ul><p><strong>Total: ${formatoCLP(p.total)}</strong></p>`;

const entrega = (p: Pedido) =>
  sinEntrega(p) ? "" : p.delivery === "retiro" ? "Retiro en el local" : `Envío a ${escapar(p.address)}, ${escapar(p.comuna)}`;

export const correoConfirmacion = (p: Pedido, enlace: string) => ({
  asunto: `Recibimos tu pago, pedido #${p.number}`,
  html: marco(`<h1>¡Gracias, ${escapar(p.customer_name)}!</h1><p>Tu pedido #${p.number} está pagado.</p>${detalle(p)}<p>${entrega(p)}</p><p><a href="${enlace}">Seguir mi pedido</a></p>`),
});

export const correoAviso = (p: Pedido, enlace: string) => ({
  asunto: `Pedido nuevo #${p.number} por ${formatoCLP(p.total)}`,
  html: marco(`<p>${escapar(p.customer_name)} · ${escapar(p.email)} · ${escapar(p.phone)}</p>${detalle(p)}<p>${entrega(p)}</p><p><a href="${enlace}">Ver en el panel</a></p>`),
});

export const correoClave = (titulo: string, clave: string, enlace: string) => ({
  asunto: `Tus fotos ya están disponibles: ${titulo}`,
  html: marco(`<p>Tu álbum <strong>${escapar(titulo)}</strong> está listo.</p><p>Entra en <a href="${enlace}">${enlace}</a> con esta clave:</p><p style="font-size:24px;letter-spacing:3px"><strong>${escapar(clave)}</strong></p>`),
});

export const correoEstado = (p: Pedido, enlace: string) => ({
  asunto: `Tu pedido #${p.number}: ${estados[p.status]}`,
  html: marco(`<p>Hola ${escapar(p.customer_name)}, tu pedido #${p.number} cambió a <strong>${estados[p.status]}</strong>.</p><p><a href="${enlace}">Ver mi pedido</a></p>`),
});
