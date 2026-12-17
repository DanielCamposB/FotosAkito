# Fotos Akito: sitio web y tienda

Sitio para un fotógrafo de Algarrobo (marca Fotos Akito): portafolio, tienda con carrito, álbumes privados con clave, videos con QR y panel de administrador.

## Estado actual
- [x] Dirección de arte aprobada
- [x] Modelo de datos, carpetas y rutas aprobados (`docs/modelo-de-datos.md`)
- [x] Fase 1: proyecto base, Supabase, autenticación, admin básico (probada en local el 2026-12-12; sin commit)
- [x] Fase 2: Home dinámico y administrable, con animaciones (probada en local el 2026-12-12; sin commit)
- [x] Fase 3: productos, variantes y tienda (probada en local el 2026-12-13; sin commit)
- [x] Fase 4: carrito, checkout y pagos (probada en local el 2026-12-13, con pago aprobado y anulado en Webpay de integración; sin commit)
- [x] Fase 5: reservas con calendario (probada en local el 2026-12-13; sin commit)
- [x] Fase 6: álbumes privados con clave (probada en local el 2026-12-14; sin commit)
- [x] Fase 7: videos con QR (probada en local el 2026-12-14; sin commit)
- [x] Fase 8: pulido, rendimiento, SEO, documentación final y pruebas (hecha en local el 2026-12-14; sin commit, a pedido del usuario)

## Comandos
`npm run db:start` (Docker abierto) · `db:script` (regenerar `supabase/crear-base.sql` tras cada migración) · `db:reset` · `crear-admin` · `album-prueba` · `dev` · `typecheck` · `lint` · `test` · `build`. Next.js 16: leer `AGENTS.md` y `node_modules/next/dist/docs/`; el middleware es `src/proxy.ts`.

## Reglas de trabajo
- Avisar al terminar cada fase. Si algo no está claro, preguntar antes de asumir.
- Migraciones SQL versionadas. RLS en todas las tablas.
- **Cada cambio de funcionalidad actualiza en el mismo cambio:** `README.md` (con changelog), `docs/MANUAL_DE_USO.md` (Cliente y Administrador, paso a paso, con espacios para capturas) y este archivo.
- Textos en español chileno. Sin testimonios ni datos inventados; usar `[TEXTO PENDIENTE]`.
- README debe cubrir: descripción, stack, instalación, `.env.example`, Supabase (migraciones, buckets, seed), pasarela, Resend, despliegue en Vercel, estructura y changelog.

## Stack obligatorio
Next.js (App Router) + React + TypeScript, Tailwind CSS, Motion (Framer Motion) + React Bits, Supabase (Postgres, Auth, Storage), Mercado Pago o Webpay Plus en sandbox detrás de una interfaz, Resend, librería `qrcode`. Moneda CLP, zona horaria America/Santiago. Mobile-first, `next/image` con WebP/AVIF, respetar `prefers-reduced-motion`.

## Requisitos
### Home (todo administrable, con orden y activar/desactivar)
Hero (foto o carrusel, nombre, botones "Ver trabajos" y "Reservar sesión"), últimos trabajos, eventos y actividades (foto, título, fecha, descripción), qué ofrezco (enlace a tienda), sobre mí, contacto y redes, footer.

### Tienda
CRUD y habilitar/deshabilitar productos (nombre, descripción, categoría, imágenes, estado, precios). Variantes editables, sin packs fijos en código.
- Fotos digitales: por foto (resolución estándar/alta)
- Fotos impresas: por tamaño
- Llaveros, poleras, gorros: packs por cantidad; cliente sube diseño e instrucciones; talla/color configurables
- Álbum: packs por cantidad de fotos
- Fotógrafo para eventos: por día, precio según tipo de evento, cliente elige fecha disponible, lugar, horario y comentarios; incluye álbum digital de 200 fotos (configurable). El pago bloquea el día (restricción en BD); admin bloquea días y ve calendario.

### Álbumes privados ("Fotos")
Acceso por clave con rate limiting; galería y lightbox; elegir fotos, tamaño y cantidad para el carrito; descarga configurable. Previews con marca de agua y baja resolución; originales en bucket privado con URLs firmadas temporales. Admin: crear, subida en lote, clave, expiración, asociar a reserva o cliente, activar; enviar clave por correo (opcional).

### Carrito y checkout
Drawer y página completa, editar variantes/cantidades, archivos y notas, persistencia (localStorage y BD con sesión), envío por zona/comuna o retiro, cupones, compra como invitado, pasos datos → entrega → resumen → pago, páginas exitoso/fallido/pendiente, correos, historial. Mezcla físicos, digitales, impresiones y reservas.
Estados de pedido: `pendiente_pago` → `pagado` → `en_produccion` → `listo_para_retiro`/`enviado` → `entregado`, o `cancelado`.

### Videos y QR
Subir video o enlace, URL pública `/v/abc123`, QR PNG y SVG (logo y colores opcionales), activar/desactivar, reemplazar sin cambiar QR, contador de reproducciones, límite de tamaño, almacenamiento tras interfaz.

### Admin
`/admin` con Supabase Auth y middleware. Dashboard (ventas del mes, pendientes, próximas reservas, más vendidos), contenido Home, productos, reservas, álbumes, videos, pedidos, cupones, configuración. Subida de imágenes con vista previa, recorte y compresión.

### Seed
Un producto por categoría, un álbum de prueba con clave y un video con QR.

## Datos reales del negocio (desde los volantes en `docs/referencias/`)
- WhatsApp +56 9 9488 4052 · @fotosakito (Instagram y Facebook) · fotosakito@gmail.com
- El Manatí 240, Villa El Mar 1, Algarrobo
- Impresión: 10x15 $1.000, 13x18 $1.500, 15x20 $2.000, 20x30 $4.000, 30x40 $6.000, 30x45 $8.000
- Packs 100 fotos + álbum: 10x15 $40.000, 13x18 $52.000, 15x20 $65.000
- Llaveros de ciprés grabados a láser: 1 $3.500; 10 $25.000; 20 $45.000; sobre 30 $2.000 c/u; sobre 100 conversable
- Las fotos de personas en los volantes no se usan en el sitio sin permiso.

## Dudas abiertas (resolver con el modelo de datos)
- Nombre del fotógrafo, fotos propias y precios de poleras, gorros, fotos digitales y eventos.

## Decisiones
(se registran al aprobarse)

- **Dirección de arte vigente (2026-12-14, reemplaza la del 12):** "Costa de Algarrobo" (idea 4 de `docs/ideas-diseno.html`): colores de mar y coral, títulos en Young Serif, botones píldora con ola (`boton`, `boton-borde`, `boton-chico` en `globals.css`), modo claro/oscuro por `data-theme`, panel con shadcn/ui (2026-12-14, reemplaza a Mantine; tokens neutros en `globals.css` bajo `:root:has(.panel)`). `fibra`/`tinta`/`papel` cambian con el modo; en zonas siempre oscuras usar `espuma` y `cuarto`.
- Ajustes del 2026-12-14 (pedido del usuario): menús, carrito, pie y acciones de listas son iconos con nombre al pasar el mouse (`icono-nav`, `boton-icono`, `con-nombre`). El "un evento por día" vale para la tienda; el administrador puede anotar eventos propios extra (`extra_events`). Migración `20261214000002` ya ejecutada en la nube.
- **Portada (2026-12-14, reemplaza el carrusel 3D):** el usuario eligió el diseño "prueba 2" (basado en meez.design/p/creative-portfolio): fotos a pantalla completa, "AKITO." en Figtree, menú numerado en texto (solo en la portada; el resto sigue con iconos). Fotos desde `hero_slides`; las iniciales en `public/portada/` son CC BY-SA y requieren el crédito de `src/lib/creditos.ts`. `components/home/Carrete.tsx` quedó sin uso, por si se quiere volver.
- **Dirección de arte anterior (2026-12-12):** portada con el carrete 3D (`docs/ejemplo-d.html`) sobre fondo oscuro; resto del sitio con la base clara de la opción A (`docs/direccion-de-arte.html`): tipografía Archivo (títulos angostos 62 % en portada), Spline Sans Mono para medidas y precios, fondo `#F3F3F1`, tinta `#121212`, acento `#C42B1C`; álbumes en `#0E0E0E`.
- Modelo aprobado (2026-12-12): Webpay Plus primero; fotos digitales se venden desde el álbum privado; un evento por día, pagado al 100 %; video máx. 50 MB; precios sin dato quedan marcados como de prueba. Supabase local con Docker durante el desarrollo.
- Fase 2 (2026-12-12): `social_links` es la única fuente de redes (contacto ya no las guarda). Hasta las fases 3 y 5, "Consultar" y "Reservar sesión" abren WhatsApp. Las colecciones del inicio se definen en `src/lib/contenido/colecciones.ts`. `src/components/reactbits/` es código de terceros. Las fotos y el evento del seed son de muestra (quitar también picsum.photos de `next.config.ts` cuando haya fotos reales).
- Fase 3 (2026-12-13): se cargaron los packs y precios de los volantes (no los 50/100/150 ni 20/30/50 del enunciado; el usuario lo aprobó). Variantes con `pricing_mode` fijo/por_unidad/cotizar e `is_test_price`. Hasta la fase 4 se pide por WhatsApp. Los ids del seed no son UUID v4: validar con `z.guid()`, no `z.uuid()`.
- Fase 4 (2026-12-13): los precios se recalculan siempre en el servidor; solo `confirmar_pago` (service_role) marca pedidos como pagados. Carrito en `localStorage` y en `carts.items` (jsonb, en vez de la tabla `cart_items` del modelo). Registro de clientes activado. Se venden en línea solo packs e impresiones con precio; eventos y cotizaciones siguen por WhatsApp; fotos digitales desde el álbum (fase 6). Sin `RESEND_API_KEY` los correos no salen. Costos de envío del seed son de prueba.
- Fase 5 (2026-12-13): la reserva es una línea del carrito (`reserva: {fecha, lugar, horario}`); `bookings` solo guarda fecha y estado, y el detalle queda en `order_items.options`. Los disparadores de la base mandan: pagado confirma, cancelado libera. No se puede reprogramar desde el panel. Los precios de eventos son de prueba.
- Fase 6 (2026-12-14): claves de 8 caracteres, buscadas por HMAC y cifradas con `ALBUM_SECRET`; sesión de álbum en cookie firmada (7 días). Original, copia de 2048 px y vista con marca de agua se generan en el navegador del admin. Las fotos compradas no se pueden borrar. Falta decidir el plan de Supabase antes de publicar (1 GB gratis no alcanza para eventos de 200 fotos).
- Fase 7 (2026-12-14): `/v/<código>` de 6 caracteres; videos en bucket privado o enlace de YouTube/Vimeo; el QR se genera en el navegador (`src/lib/video/qr.ts`) y el logo se guarda dentro de `qr_options`. No imprimir QR hasta tener dominio y `NEXT_PUBLIC_SITE_URL`.
- Fase 8 (2026-12-14): sin `loading.tsx` para que las páginas inexistentes respondan 404; sin CSP. Pendiente para publicar: lista en README → "Antes de publicar".
