# Fotos Akito

Sitio web y tienda para Fotos Akito (Algarrobo): portafolio, productos y servicios, álbumes privados, videos con QR y panel de administrador.

**Estado:** las 8 fases están hechas y probadas en local. Falta publicar (ver [Antes de publicar](#antes-de-publicar)). Ver [CLAUDE.md](CLAUDE.md).

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · React Bits (TiltedCard) · Supabase (PostgreSQL, Auth, Storage) · `qrcode` · Vitest. El carrete, las olas y las apariciones son CSS y JavaScript propios; El panel usa shadcn/ui (menú lateral, tarjetas y gráfico con Recharts; código en `src/components/ui/`, sobre Radix) e iconos de Tabler.
Dirección de arte "Costa de Algarrobo", con modo claro y oscuro: los colores y los botones (`boton`, `boton-borde`) están en `src/app/globals.css`.
Pagos con Webpay Plus (REST) y correos con Resend.

## Instalación local
Requisitos: Node 22 o superior y Docker Desktop abierto.

```bash
npm install
npm run db:start          # la primera vez descarga las imágenes de Docker
cp .env.example .env.local
npx supabase status       # copia aquí la URL, la clave publicable y la secreta
npm run db:reset          # aplica migraciones y seed (borra los datos locales)
npm run crear-admin       # usa ADMIN_EMAIL y ADMIN_PASSWORD de .env.local
npm run album-prueba      # álbum con fotos generadas; muestra su clave (requiere ALBUM_SECRET)
npm run dev               # http://localhost:3000
```
El panel está en `/admin`. Si ya tienes la base con datos, aplica solo las migraciones nuevas con `npx supabase migration up`.

## Variables de entorno
| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (navegador) |
| `SUPABASE_SECRET_KEY` | Clave secreta, solo servidor y scripts |
| `ALBUM_SECRET` | 32 caracteres o más, aleatorio. Firma y cifra las claves de álbum; **si cambia, las claves dejan de funcionar** |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Solo para `npm run crear-admin` (mínimo 10 caracteres) |
| `NEXT_PUBLIC_SITE_URL` | Dirección pública del sitio; arma el retorno de Webpay y los enlaces de los correos |
| `WEBPAY_ENV` | Vacío o `integracion` para pruebas; `produccion` para cobrar de verdad |
| `WEBPAY_COMMERCE_CODE`, `WEBPAY_API_KEY` | Solo en producción: los entrega Transbank |
| `RESEND_API_KEY`, `RESEND_FROM` | Envío de correos y remitente |
| `ADMIN_NOTIFY_EMAIL` | Correo que recibe el aviso de cada pedido pagado |

`.env.local` no se sube al repositorio.

## Supabase
- **Migraciones:** `supabase/migrations/`. Cada cambio de esquema es un archivo nuevo.
- **Script único:** `supabase/crear-base.sql` junta todas las migraciones para crear la base de un proyecto nuevo. Se genera con `npm run db:script`; hay que volver a generarlo al agregar una migración.
- **Seed:** `supabase/seed.sql`: contacto, redes, textos, secciones y servicios (tomados de los volantes), más fotos y un evento **de muestra** (imágenes de picsum.photos, se reemplazan desde el panel). Se puede ejecutar más de una vez. Incluye un producto por categoría con los precios de los volantes; los marcados como **de prueba** son inventados y hay que reemplazarlos. El álbum de prueba se crea aparte con `npm run album-prueba` (la clave depende de `ALBUM_SECRET`, por eso no va en el seed). Trae un video de muestra en `/v/demo01` (enlace a Big Buck Bunny, película libre de Blender). También carga comunas de envío con costos **de prueba**.
- **Buckets:** `publico` (lectura pública, escritura solo del administrador; JPG o WebP de hasta 3 MB) y `disenos` (privado; archivos de clientes, JPG, PNG, WebP o PDF de hasta 10 MB), `album-originales` (privado; originales y copia de 2048 px, hasta 25 MB) y `album-vistas` (privado; vistas con marca de agua) y `videos` (privado; MP4 o WebM de hasta 50 MB), creados por migración.
- **Seguridad:** RLS en todas las tablas. El registro público está activado para las cuentas de clientes; el rol de administrador solo lo asigna `crear-admin`. Los pedidos los crea y marca como pagados únicamente el servidor.
- **Base actual:** `profiles`, `site_settings`, `hero_slides`, `works`, `events`, `offerings`, `social_links`, `categories`, `products`, `product_images`, `product_variants`, `coupons`, `shipping_zones`, `carts`, `orders`, `order_items`, `order_status_history`, `payments`, `request_log`, `bookings`, `blocked_dates`, `albums`, `album_photos` y `videos`. El carrito de usuarios con cuenta se guarda como JSON en `carts`.
- **Álbumes:** el visitante no lee las tablas ni los archivos; el servidor revisa la clave (10 intentos cada 10 minutos por IP) y entrega enlaces temporales. Las copias se generan en el navegador del administrador al subir.
- **Reservas:** un evento por día, garantizado por un índice único en `bookings`. La fecha se retiene 30 minutos mientras se paga, se libera si el pago se anula o rechaza, y queda confirmada cuando el pedido pasa a pagado. Cancelar el pedido la libera.
- **Videos:** `/v/<código>` es público para quien tenga el enlace; la tabla y los archivos no se pueden listar. El archivo se entrega con un enlace temporal de 4 horas. El almacenamiento está detrás de `src/lib/video/` (`almacen.ts` y `subir.ts`). La reproducción se cuenta al darle play, con un tope de 20 por IP cada 10 minutos. El QR se genera en el navegador con `NEXT_PUBLIC_SITE_URL`: **definirla antes de imprimir**.

El modelo completo está en [docs/modelo-de-datos.md](docs/modelo-de-datos.md).

## Pasarela de pago
Webpay Plus, detrás de la interfaz `Pasarela` (`src/lib/pagos/`). En integración funciona sin configurar nada: usa el comercio de prueba público de Transbank.

El retorno es `/api/pagos/retorno`. El pedido queda pagado solo si Webpay aprueba y el monto coincide. Si la confirmación falla, el cliente ve "pago en revisión" y el pedido se verifica desde el panel.

**Datos de prueba de Transbank (no mueven dinero):** VISA `4051 8856 0044 6623`, CVV `123`, cualquier vencimiento futuro (aprobada); Mastercard `5186 0595 5959 0568` (rechazada). En el banco simulado: RUT `11.111.111-1`, clave `123`.

Para producción: contratar Webpay Plus, definir `WEBPAY_ENV=produccion`, `WEBPAY_COMMERCE_CODE` y `WEBPAY_API_KEY`, y completar la validación que pide Transbank.

## Correo (Resend)
Se envían: confirmación al cliente, aviso al administrador (`ADMIN_NOTIFY_EMAIL`) y cambios de estado. Crear una cuenta en Resend, verificar el dominio y definir `RESEND_API_KEY` y `RESEND_FROM`. **Sin clave no se envía nada:** solo se anota el asunto en la consola del servidor.

## Despliegue en Vercel
1. Crear un proyecto Supabase en la nube y crear la base: en el SQL Editor, pegar y ejecutar `supabase/crear-base.sql` (o, por consola, `npx supabase link` y `npx supabase db push`). El seed se carga aparte desde el editor SQL (`supabase/seed.sql`); contiene contenido de muestra, así que borra desde el panel lo que no corresponda.
2. En ese proyecto, activar el registro (Authentication), idealmente con confirmación de correo y protección contra abuso.
3. Importar el repositorio en Vercel y definir las variables de entorno de la tabla de arriba (incluida `ALBUM_SECRET`, distinta de la local). `NEXT_PUBLIC_SITE_URL` debe estar antes de compilar: si cambia, hay que volver a desplegar.
4. Crear la cuenta de administrador ejecutando `npm run crear-admin` con las variables del proyecto en la nube.

El plan gratuito de Supabase tiene 1 GB de almacenamiento: con fotos de 8 MB caben unas 100. Para eventos de 200 fotos se necesita el plan pagado.

Estos pasos aún no se han probado: no hay despliegue.

## Antes de publicar
- [ ] Nombre del fotógrafo y texto "Sobre mí" (panel → Contenido del inicio).
- [ ] Fotos propias en el carrete, trabajos, eventos y servicios; después, quitar picsum.photos de `next.config.ts`.
- [ ] Borrar el evento, el video (`/v/demo01`) y el álbum de prueba.
- [ ] Reemplazar los precios de prueba y los costos de envío.
- [ ] Dominio y `NEXT_PUBLIC_SITE_URL` (recién ahí imprimir códigos QR).
- [ ] Cuenta de Resend con el dominio verificado.
- [ ] Contrato de Webpay Plus y variables de producción.
- [ ] Plan de Supabase según la cantidad de fotos y videos.
- [ ] Probar en el sitio publicado una compra, una reserva, un álbum y un QR desde un teléfono.

## SEO y seguridad
- Título y descripción por página, dirección canónica, vista previa al compartir (usa el logo) y datos del negocio (schema.org) en el inicio, tomados de Configuración y Redes.
- `/sitemap.xml` (inicio, trabajos, tienda, reservar y productos visibles) y `/robots.txt`. Panel, cuenta, carrito, pago, pedidos, álbumes y videos llevan `noindex`.
- Cabeceras: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Permissions-Policy`. No hay `Content-Security-Policy`.

## Comandos
`npm run dev` · `build` · `lint` · `typecheck` · `test` (las pruebas de permisos requieren la base local en marcha).

## Estructura
```
src/app/(sitio)/   sitio público: inicio, trabajos, tienda, reservar, fotos, carrito, checkout, pedido y cuenta
src/app/v/          video que abre el QR
src/app/           ingresar y admin
src/components/    home, tienda, carrito, admin y reactbits (código de terceros)
src/lib/           auth, contenido, carrito, pagos, pedidos, correo, video y QR, cliente de Supabase
src/proxy.ts       exige sesión en /admin y /cuenta (antes "middleware")
supabase/          migraciones, seed y configuración local
scripts/  tests/   utilidades y pruebas
docs/              manual, modelo de datos y maquetas de diseño
```

## Changelog
### 0.12.0 (2026-12-14): panel con shadcn/ui
- Panel más sencillo: menú agrupado (Tienda, Trabajo, Sitio) que se contrae a iconos y recuerda su estado, fondo neutro con coral como acento, tarjetas planas, letra Geist y mensaje cuando no hay ventas.
- Se quitó Mantine.

### 0.11.0 (2026-12-14): portada nueva
- Fotos a pantalla completa que se alternan cada 7 segundos, "AKITO." gigante, menú numerado, hora de Chile, carrito y modo oscuro. Reemplaza el carrusel 3D.
- Las fotos son las de **Contenido del inicio → Fotos de la portada**. Iniciales: tres de Algarrobo en `public/portada/`, de Wikimedia Commons (CC BY-SA); su crédito está en `src/lib/creditos.ts` y se muestra en la portada.

### 0.10.0 (2026-12-14)
- Ingreso nuevo, con pestañas Ingresar / Crear cuenta y botón para ver la contraseña.
- Menú, carrito, pie de página, contacto y botones de las listas del panel con iconos.
- Reservas: bloquear varios días de una vez y anotar eventos propios, incluso en días ya reservados. **Requiere ejecutar `supabase/migrations/20261214000002_eventos_propios.sql`.**

### 0.9.0 (2026-12-14): nuevo diseño
- Estilo "Costa de Algarrobo": colores de mar, títulos en Young Serif, botones redondos con ola y esquinas redondeadas.
- Modo claro y oscuro (sigue al equipo y se recuerda la elección).
- Animaciones: olas, entrada entre páginas, productos escalonados y efectos al pasar el mouse.
- Panel nuevo: menú lateral con iconos (cajón en el teléfono) y resumen con tarjetas y ventas de 6 meses.

### 0.8.0 (2026-12-14): fase 8
- SEO: metadatos, vista previa al compartir, datos del negocio, sitemap y robots.
- Páginas propias para direcciones que no existen y para errores.
- Cabeceras de seguridad.
- En pantallas chicas el menú de la portada muestra solo Tienda, Mis fotos y Carrito.

### 0.7.0 (2026-12-14): fase 7
- Panel "Videos y QR": subir un video (MP4 o WebM, máximo 50 MB) o pegar un enlace de YouTube o Vimeo, activar, reemplazar sin cambiar el QR y borrar.
- QR en PNG y SVG, con colores y logo opcionales y aviso si el contraste es bajo.
- Página pública `/v/<código>` con contador de reproducciones.

### 0.6.0 (2026-12-14): fase 6
- `/fotos`: ingreso con clave, galería con visor y marca de agua, selección de fotos para comprar en digital o impresas.
- Descarga de las fotos compradas desde la página del pedido, y descarga libre si el álbum la permite.
- Panel de álbumes: crear, subir en lote, clave (ver, cambiar, enviar), vencimiento, reserva o cliente, activar y borrar.

### 0.5.0 (2026-12-13): fase 5
- `/reservar`: tipo de evento, calendario de días disponibles, lugar, horario y comentarios; se paga junto al resto del carrito.
- La base de datos impide dos reservas el mismo día y reservar días bloqueados o pasados.
- Panel: calendario de reservas, bloqueo de días y próximas reservas en el resumen.
- "Reservar sesión" abre el calendario en vez de WhatsApp.

### 0.4.0 (2026-12-13): fase 4
- Carrito (panel lateral y página), archivos de diseño y notas, guardado en el navegador y en la cuenta.
- Compra en pasos con retiro o envío por comuna, cupones y compra como invitado.
- Pago con Webpay Plus, páginas de resultado, página del pedido e historial en "Mi cuenta".
- Correos de pedido (requieren Resend).
- Panel: pedidos con filtros y cambio de estado, cupones, costos de envío y resumen de ventas.
- Cuentas de clientes.

### 0.3.0 (2026-12-13): fase 3
- Tienda en `/tienda` con filtro por categoría y ficha de producto; se pide por WhatsApp.
- Panel de productos: categorías, fotos, variantes (precio total, por unidad o a conversar), tallas, colores, ocultar y borrar (borrar un producto lo archiva).
- "Qué ofrezco" puede enlazar a un producto.
- **Corrección:** el panel no dejaba editar, ocultar ni borrar el contenido cargado por el seed.

### 0.2.0 (2026-12-12): fase 2
- Portada con carrete 3D, secciones de trabajos, eventos, servicios, sobre mí y contacto, y pie de página.
- Página `/trabajos` con galería y visor.
- Editor de contenido en `/admin/contenido`: textos, fotos con recorte y compresión, orden, ocultar y borrar.
- Bucket `publico` y tablas de contenido con RLS.
- Instagram y Facebook pasan de Configuración a Redes sociales.
- Mientras no exista la tienda ni el calendario, "Consultar" y "Reservar sesión" abren WhatsApp.

### 0.1.0 (2026-12-12): fase 1
- Proyecto base con Next.js, Tailwind y la dirección de arte aprobada.
- Migración inicial: perfiles, roles, configuración y políticas RLS.
- Ingreso de administrador y panel básico.
- Configuración editable de datos de contacto.
- Portada provisional con botón de WhatsApp.
