export const estados = {
  pendiente_pago: "Pendiente de pago",
  pagado: "Pagado",
  en_produccion: "En producción",
  listo_para_retiro: "Listo para retiro",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
} as const;

export type Estado = keyof typeof estados;
/** Estados que cuentan como venta. */
export const vendidos: Estado[] = ["pagado", "en_produccion", "listo_para_retiro", "enviado", "entregado"];

export type ItemPedido = {
  id: string;
  product_name: string;
  variant_name: string;
  unit_price: number;
  quantity: number;
  options: { talla?: string; color?: string; fecha?: string; horario?: string; lugar?: string; foto?: string; digital?: boolean; alta?: boolean };
  album_photo_id: string | null;
  notes: string;
  files: { ruta: string; nombre: string }[];
};

/** Reservas y fotos digitales no se retiran ni se envían. */
export const sinEntrega = (p: { order_items: { options: { fecha?: string; digital?: boolean } }[] }) =>
  p.order_items.every((i) => i.options.fecha || i.options.digital);

export type Pedido = {
  id: string;
  number: number;
  public_token: string;
  customer_name: string;
  email: string;
  phone: string;
  delivery: "retiro" | "envio";
  address: string;
  comuna: string;
  notes: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  coupon_code: string | null;
  status: Estado;
  created_at: string;
  order_items: ItemPedido[];
};
