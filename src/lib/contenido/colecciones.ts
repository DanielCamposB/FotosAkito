import { z } from "zod";

const texto = (max = 120) => z.string().trim().min(1, "Completa este campo").max(max, `Máximo ${max} caracteres`);
const opcional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const marcado = z.string().transform((v) => v === "on");
const lista = z.string().transform((v) => [...new Set(v.split(",").map((s) => s.trim()).filter(Boolean))]);
/** Número entero opcional; admite "$25.000". */
const entero = (minimo: number) =>
  z
    .string()
    .transform((v) => v.replace(/[\s.$]/g, ""))
    .pipe(z.string().regex(/^\d{0,8}$/, "Escribe solo números"))
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || v >= minimo, `Debe ser ${minimo} o más`);

export const tiposCategoria = [
  ["pack", "Packs por cantidad"],
  ["impresion", "Impresión por tamaño"],
  ["digital", "Fotos digitales"],
  ["evento", "Fotógrafo por día"],
] as const;

export const formasCobro = [
  ["fijo", "Precio total"],
  ["por_unidad", "Precio por unidad desde una cantidad"],
  ["cotizar", "A conversar (sin precio)"],
] as const;

export type Campo = {
  name: string;
  label: string;
  type: "text" | "textarea" | "date" | "url" | "checkbox" | "select" | "number";
  /** Opciones fijas de un select; las que salen de la base las entrega la página. */
  opciones?: readonly (readonly [string, string])[];
};

export type Coleccion = {
  grupo: "contenido" | "tienda";
  tabla: string;
  /** Columna que apunta al registro que las contiene (fotos y precios de un producto). */
  padre?: string;
  /** El enlace (slug) se genera desde el nombre al crear. */
  conSlug?: boolean;
  /** Borrar solo marca deleted_at, para no perder el historial de ventas. */
  borradoSuave?: boolean;
  titulo: string;
  singular: string;
  ayuda: string;
  /** Proporción ancho/alto del recorte; sin valor, la colección no lleva foto. */
  recorte?: number;
  fotoOpcional?: boolean;
  /** Campo que identifica cada elemento en la lista. */
  etiqueta: string;
  campos: Campo[];
  schema: z.ZodType<Record<string, unknown>>;
};

export const colecciones = {
  carrete: {
    grupo: "contenido",
    tabla: "hero_slides",
    titulo: "Fotos de la portada",
    singular: "foto",
    ayuda: "Se alternan en la portada a pantalla completa. Usa fotos horizontales; entre 3 y 5 es lo ideal. La descripción es el nombre que se ve.",
    recorte: 16 / 9,
    etiqueta: "alt",
    campos: [{ name: "alt", label: "Descripción de la foto (la leen los lectores de pantalla)", type: "text" }],
    schema: z.object({ alt: texto() }),
  },
  trabajos: {
    grupo: "contenido",
    tabla: "works",
    titulo: "Trabajos",
    singular: "trabajo",
    ayuda: "La portada muestra los marcados como destacados; la página Trabajos muestra todos los activos.",
    recorte: 4 / 5,
    etiqueta: "title",
    campos: [
      { name: "title", label: "Título", type: "text" },
      { name: "category", label: "Categoría (opcional)", type: "text" },
      { name: "is_featured", label: "Destacar en la portada", type: "checkbox" },
    ],
    schema: z.object({ title: texto(), category: opcional(60), is_featured: marcado }),
  },
  eventos: {
    grupo: "contenido",
    tabla: "events",
    titulo: "Eventos y actividades",
    singular: "evento",
    ayuda: "Novedades en las que participas o participaste.",
    recorte: 3 / 2,
    etiqueta: "title",
    campos: [
      { name: "title", label: "Título", type: "text" },
      { name: "event_date", label: "Fecha", type: "date" },
      { name: "description", label: "Descripción breve", type: "textarea" },
    ],
    schema: z.object({ title: texto(), event_date: z.iso.date("Elige una fecha"), description: opcional(300) }),
  },
  ofrezco: {
    grupo: "contenido",
    tabla: "offerings",
    titulo: "Qué ofrezco",
    singular: "servicio",
    ayuda: "Lista de productos y servicios. La foto es opcional.",
    recorte: 4 / 3,
    fotoOpcional: true,
    etiqueta: "title",
    campos: [
      { name: "title", label: "Nombre", type: "text" },
      { name: "description", label: "Descripción breve", type: "textarea" },
      { name: "product_id", label: "Producto de la tienda (opcional)", type: "select" },
    ],
    schema: z.object({
      title: texto(),
      description: opcional(300),
      product_id: z.union([z.literal("").transform(() => null), z.guid()]),
    }),
  },
  redes: {
    grupo: "contenido",
    tabla: "social_links",
    titulo: "Redes sociales",
    singular: "red",
    ayuda: "Enlaces que aparecen en Contacto y al pie de la página.",
    etiqueta: "network",
    campos: [
      { name: "network", label: "Nombre de la red", type: "text" },
      { name: "url", label: "Enlace (empieza con https://)", type: "url" },
    ],
    schema: z.object({
      network: texto(40),
      url: z.string().trim().pipe(z.url({ protocol: /^https$/, error: "Pega el enlace completo, con https://" })),
    }),
  },
  categorias: {
    grupo: "tienda",
    tabla: "categories",
    conSlug: true,
    titulo: "Categorías",
    singular: "categoría",
    ayuda: "Agrupan los productos en la tienda. Ocultar una categoría oculta sus productos.",
    etiqueta: "name",
    campos: [
      { name: "name", label: "Nombre", type: "text" },
      { name: "kind", label: "Tipo", type: "select", opciones: tiposCategoria },
    ],
    schema: z.object({ name: texto(60), kind: z.enum(["digital", "impresion", "pack", "evento"]) }),
  },
  productos: {
    grupo: "tienda",
    tabla: "products",
    conSlug: true,
    borradoSuave: true,
    titulo: "Productos",
    singular: "producto",
    ayuda: "Lo que se vende en la tienda.",
    etiqueta: "name",
    campos: [
      { name: "name", label: "Nombre", type: "text" },
      { name: "category_id", label: "Categoría", type: "select" },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "allows_design", label: "El cliente envía su diseño e instrucciones", type: "checkbox" },
      { name: "tallas", label: "Tallas, separadas por coma (opcional)", type: "text" },
      { name: "colores", label: "Colores, separados por coma (opcional)", type: "text" },
    ],
    schema: z
      .object({
        name: texto(80),
        category_id: z.guid("Elige una categoría"),
        description: opcional(2000),
        allows_design: marcado,
        tallas: lista,
        colores: lista,
      })
      .transform(({ tallas, colores, ...resto }) => ({ ...resto, options: { tallas, colores } })),
  },
  fotos: {
    grupo: "tienda",
    tabla: "product_images",
    padre: "product_id",
    titulo: "Fotos del producto",
    singular: "foto",
    ayuda: "La primera es la que aparece en el catálogo.",
    recorte: 1,
    etiqueta: "alt",
    campos: [{ name: "alt", label: "Descripción de la foto (la leen los lectores de pantalla)", type: "text" }],
    schema: z.object({ alt: texto() }),
  },
  variantes: {
    grupo: "tienda",
    tabla: "product_variants",
    padre: "product_id",
    titulo: "Precios",
    singular: "precio",
    ayuda: "Cada tamaño, pack o tipo de evento con su precio.",
    etiqueta: "name",
    campos: [
      { name: "name", label: "Nombre (por ejemplo: Pack de 10, 13x18, Matrimonio)", type: "text" },
      { name: "pricing_mode", label: "Forma de cobro", type: "select", opciones: formasCobro },
      { name: "price_clp", label: "Precio en pesos", type: "number" },
      { name: "quantity", label: "Unidades que incluye (opcional)", type: "number" },
      { name: "min_quantity", label: "Desde cuántas unidades (precio por unidad)", type: "number" },
      { name: "photos_included", label: "Fotos incluidas (álbumes y eventos)", type: "number" },
      { name: "full_resolution", label: "Solo foto digital: entrega el archivo original (sin marcar, copia de 2048 px)", type: "checkbox" },
      { name: "is_test_price", label: "Es un precio de prueba (se avisa en la tienda)", type: "checkbox" },
    ],
    schema: z
      .object({
        name: texto(80),
        pricing_mode: z.enum(["fijo", "por_unidad", "cotizar"]),
        price_clp: entero(0),
        quantity: entero(1),
        min_quantity: entero(1),
        photos_included: entero(1),
        full_resolution: marcado,
        is_test_price: marcado,
      })
      .superRefine((v, ctx) => {
        const falta = (campo: string, message: string) => ctx.addIssue({ code: "custom", path: [campo], message });
        if (v.pricing_mode !== "cotizar" && v.price_clp === null) falta("price_clp", "Escribe el precio");
        if (v.pricing_mode === "por_unidad" && v.min_quantity === null) falta("min_quantity", "Indica desde cuántas unidades");
      })
      .transform((v) => (v.pricing_mode === "cotizar" ? { ...v, price_clp: null } : v)),
  },
  cupones: {
    grupo: "tienda",
    tabla: "coupons",
    titulo: "Cupones",
    singular: "cupón",
    ayuda: "Descuentos que el cliente escribe al pagar. Se aplican a los productos, no al envío. Ocultar un cupón lo desactiva.",
    etiqueta: "code",
    campos: [
      { name: "code", label: "Código (letras y números, sin espacios)", type: "text" },
      { name: "kind", label: "Tipo de descuento", type: "select", opciones: [["porcentaje", "Porcentaje"], ["monto", "Monto en pesos"]] },
      { name: "value", label: "Valor (porcentaje o pesos)", type: "number" },
      { name: "min_total", label: "Compra mínima (opcional)", type: "number" },
      { name: "max_uses", label: "Máximo de usos (opcional)", type: "number" },
      { name: "ends_at", label: "Válido hasta (opcional)", type: "date" },
    ],
    schema: z
      .object({
        code: z.string().trim().toUpperCase().pipe(z.string().regex(/^[A-Z0-9-]{3,30}$/, "De 3 a 30 letras o números")),
        kind: z.enum(["porcentaje", "monto"]),
        value: entero(1),
        min_total: entero(0),
        max_uses: entero(1),
        ends_at: z.union([z.literal("").transform(() => null), z.iso.date()]),
      })
      .superRefine((v, ctx) => {
        if (v.value === null) ctx.addIssue({ code: "custom", path: ["value"], message: "Escribe el valor" });
        else if (v.kind === "porcentaje" && v.value > 100) ctx.addIssue({ code: "custom", path: ["value"], message: "Máximo 100" });
      })
      .transform((v) => ({ ...v, min_total: v.min_total ?? 0 })),
  },
  envios: {
    grupo: "tienda",
    tabla: "shipping_zones",
    titulo: "Costos de envío",
    singular: "comuna",
    ayuda: "Comunas a las que envías y su costo. El retiro en el local siempre es gratis.",
    etiqueta: "comuna",
    campos: [
      { name: "comuna", label: "Comuna", type: "text" },
      { name: "cost", label: "Costo en pesos", type: "number" },
      { name: "is_test_price", label: "Es un precio de prueba (se avisa al cliente)", type: "checkbox" },
    ],
    schema: z
      .object({ comuna: texto(60), cost: entero(0), is_test_price: marcado })
      .superRefine((v, ctx) => {
        if (v.cost === null) ctx.addIssue({ code: "custom", path: ["cost"], message: "Escribe el costo" });
      }),
  },
} satisfies Record<string, Coleccion>;

export type ColeccionId = keyof typeof colecciones;

export function esColeccion(id: string): id is ColeccionId {
  return Object.hasOwn(colecciones, id);
}
