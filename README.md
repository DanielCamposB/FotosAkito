# Fotos Akito

Sitio web, tienda y panel de administración para **Fotos Akito**, fotógrafo de Algarrobo (Chile). Incluye portafolio administrable, tienda con carrito y pago Webpay Plus, reservas de eventos con calendario, álbumes privados con clave, videos con código QR y un panel para gestionarlo todo.

> **Estado:** las 8 fases están terminadas y probadas en local. Todavía no hay despliegue: ver [Antes de publicar](#antes-de-publicar). El contexto del proyecto y las reglas de trabajo están en [CLAUDE.md](CLAUDE.md).

## Contenido

- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Arquitectura](#arquitectura)
- [Puesta en marcha](#puesta-en-marcha)
- [Variables de entorno](#variables-de-entorno)
- [Scripts](#scripts)
- [Base de datos (Supabase)](#base-de-datos-supabase)
- [Seguridad](#seguridad)
- [Rendimiento](#rendimiento)
- [Pagos (Webpay Plus)](#pagos-webpay-plus)
- [Correo (Resend)](#correo-resend)
- [Pruebas y calidad](#pruebas-y-calidad)
- [Despliegue en Vercel](#despliegue-en-vercel)
- [Antes de publicar](#antes-de-publicar)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Convenciones](#convenciones)
- [Solución de problemas](#solución-de-problemas)
- [Changelog](#changelog)

## Funcionalidades

| Área | Qué hace |
|---|---|
| **Inicio** | Portada con fotos a pantalla completa, últimos trabajos, eventos, servicios, sobre mí y contacto. Todo se administra desde el panel, con orden y opción de ocultar. |
| **Tienda** | Catálogo por categoría con variantes de precio (fijo, por unidad o a conversar), tallas, colores y subida de diseños del cliente. |
| **Carrito y pago** | Cajón y página completa, guardado en el navegador y en la cuenta, envío por comuna o retiro, cupones, compra como invitado y pago con Webpay Plus. |
| **Reservas** | Calendario de días disponibles para contratar fotógrafo. La base de datos impide dos reservas el mismo día. |
| **Álbumes privados** | Acceso con clave (con límite de intentos), galería con marca de agua, compra de fotos digitales o impresas y descarga configurable. |
| **Videos y QR** | URL pública `/v/<código>`, QR en PNG y SVG con logo y colores, reemplazo del video sin cambiar el QR y contador de reproducciones. |
| **Panel `/admin`** | Resumen de ventas, pedidos, productos, reservas, álbumes, videos, cupones, contenido del inicio y configuración. |

El paso a paso para clientes y administrador está en [docs/MANUAL_DE_USO.md](docs/MANUAL_DE_USO.md).

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) · React 19 · TypeScript |
| Estilos | Tailwind CSS 4. Tokens de la dirección de arte "Costa de Algarrobo" (modo claro y oscuro) en `src/app/globals.css` |
| UI | shadcn/ui sobre Radix en el panel (`src/components/ui/`), Recharts, iconos de Tabler y React Bits (TiltedCard). Las animaciones del sitio son CSS y JavaScript propios |
| Backend | Supabase: PostgreSQL con RLS, Auth y Storage (`@supabase/ssr`) |
| Pagos | Webpay Plus (API REST), detrás de la interfaz `Pasarela` |
| Correo | Resend |
| Validación | Zod |
| Pruebas | Vitest |

## Arquitectura

```mermaid
flowchart LR
  B[Navegador] -->|solicitud| P[proxy.ts<br/>exige sesión en /admin y /cuenta]
  P --> RSC[Server Components<br/>y Server Actions]
  RSC -->|clave publicable + cookie de sesión<br/>sujeto a RLS| SB[(Supabase<br/>Postgres · Auth · Storage)]
  RSC -->|clave secreta, solo servidor<br/>pedidos, pagos, álbumes| SB
  RSC --> W[Webpay Plus]
  RSC --> R[Resend]
  W -->|retorno| API[/api/pagos/retorno/]
  API --> SB
```

**Principios:**

- **Toda la lectura y escritura ocurre en el servidor.** Las páginas son Server Components y las mutaciones son Server Actions. El navegador nunca recibe la clave secreta.
- **Dos clientes de Supabase:**
  - `src/lib/supabase/server.ts` usa la sesión del usuario y respeta RLS. Es el cliente por defecto.
  - `src/lib/supabase/admin.ts` usa la clave secreta. Se reserva para operaciones que el usuario no debe poder hacer directamente: crear pedidos, confirmar pagos, validar claves de álbum y firmar enlaces privados.
- **El servidor es la única fuente de verdad de los precios.** `cotizar()` (`src/lib/carrito/servidor.ts`) recalcula el carrito completo antes de crear el pedido, y el pago se rechaza si el total no coincide con el que vio el cliente.
- **Las reglas críticas viven en la base de datos:** la unicidad de reservas por día, la retención de fechas y la confirmación de pagos se hacen con índices y funciones SQL, no solo en el código.
- **Las integraciones externas están detrás de interfaces:** la pasarela de pago (`src/lib/pagos/`) y el almacenamiento de videos (`src/lib/video/`) se pueden reemplazar sin tocar el resto.

## Puesta en marcha

Requisitos: **Node 22 o superior**, y además una de estas dos opciones:

- **Docker Desktop**, para Supabase local (recomendado para desarrollar).
- **Un proyecto de Supabase en la nube**, si no se usa Docker.

### Opción A: Supabase local (Docker)

```bash
npm install
npm run db:start          # la primera vez descarga las imágenes de Docker
cp .env.example .env.local
npx supabase status       # copiar a .env.local la URL, la clave publicable y la secreta
npm run db:reset          # aplica migraciones y seed (borra los datos locales)
npm run crear-admin       # usa ADMIN_EMAIL y ADMIN_PASSWORD de .env.local
npm run album-prueba      # álbum con fotos generadas; muestra su clave (requiere ALBUM_SECRET)
npm run dev               # http://localhost:3000
```

Si la base ya tiene datos, aplica solo las migraciones nuevas con `npx supabase migration up`.

### Opción B: Supabase en la nube

1. En el SQL Editor del proyecto, ejecutar `supabase/crear-base.sql` y después `supabase/seed.sql`.
2. `cp .env.example .env.local` y completar las variables con los datos de **Project Settings → API Keys**. `NEXT_PUBLIC_SUPABASE_URL` es la URL de la API (`https://<id>.supabase.co`), **no** la dirección del dashboard.
3. `npm install`, `npm run crear-admin` y `npm run dev`.

El panel está en `/admin` (ingreso en `/ingresar`).

## Variables de entorno

Plantilla en [.env.example](.env.example). El archivo `.env.local` está ignorado por git.

| Variable | Requerida | Ámbito | Uso |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | Público | URL de la API del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | Público | Clave publicable (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | Sí | Servidor | Clave secreta (`sb_secret_…`). Nunca con prefijo `NEXT_PUBLIC_` |
| `ALBUM_SECRET` | Para álbumes | Servidor | 32 caracteres aleatorios o más. Firma y cifra las claves de álbum: **si cambia, las claves existentes dejan de funcionar** |
| `NEXT_PUBLIC_SITE_URL` | En producción | Público | URL pública del sitio. Arma el retorno de Webpay, los enlaces de los correos y los QR. Se incrusta al compilar |
| `WEBPAY_ENV` | No | Servidor | Vacío o `integracion` para pruebas; `produccion` para cobrar de verdad |
| `WEBPAY_COMMERCE_CODE`, `WEBPAY_API_KEY` | En producción | Servidor | Credenciales que entrega Transbank |
| `RESEND_API_KEY`, `RESEND_FROM` | Para enviar correos | Servidor | Sin clave, los correos solo se anotan en la consola |
| `ADMIN_NOTIFY_EMAIL` | No | Servidor | Recibe el aviso de cada pedido pagado. Si falta, se usa el correo de contacto del sitio |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Solo para el script | Scripts | Credenciales que usa `npm run crear-admin`. Se pueden borrar después |

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run typecheck` | Genera los tipos de rutas y ejecuta `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest. Las pruebas de RLS solo corren contra Supabase local |
| `npm run db:start` / `db:stop` | Inicia o detiene Supabase local (Docker) |
| `npm run db:reset` | Recrea la base local con migraciones y seed |
| `npm run db:script` | Regenera `supabase/crear-base.sql` a partir de las migraciones |
| `npm run crear-admin` | Crea una cuenta de administrador, o asciende una existente |
| `npm run album-prueba` | Crea un álbum de prueba con fotos generadas |

## Base de datos (Supabase)

- **Migraciones** en `supabase/migrations/`: cada cambio de esquema es un archivo nuevo. Después de agregar una, ejecutar `npm run db:script` para regenerar `supabase/crear-base.sql`, el script único para crear la base en un proyecto nuevo.
- **Seed** (`supabase/seed.sql`, se puede ejecutar más de una vez):
  - Contacto, redes, textos, secciones y servicios, tomados de los volantes del negocio.
  - Fotos y un evento **de muestra**, con imágenes de picsum.photos que se reemplazan desde el panel.
  - Un producto por categoría con los precios de los volantes. Los marcados como **de prueba** son inventados y hay que reemplazarlos.
  - Comunas de envío con costos **de prueba**.
  - Un video de muestra en `/v/demo01` (Big Buck Bunny, película libre de Blender).
  - El álbum de prueba **no** está en el seed: se crea con `npm run album-prueba`, porque su clave depende de `ALBUM_SECRET`.
- **Tablas:** `profiles`, `site_settings`, `hero_slides`, `works`, `events`, `offerings`, `social_links`, `categories`, `products`, `product_images`, `product_variants`, `coupons`, `shipping_zones`, `carts`, `orders`, `order_items`, `order_status_history`, `payments`, `request_log`, `bookings`, `blocked_dates`, `albums`, `album_photos`, `videos` y `extra_events`. El carrito de usuarios con cuenta se guarda como JSON en `carts`.
- **Buckets de Storage** (los crean las migraciones):

  | Bucket | Acceso | Contenido |
  |---|---|---|
  | `publico` | Lectura pública; escritura solo del administrador | Imágenes del sitio (JPG o WebP, hasta 3 MB) |
  | `disenos` | Privado | Archivos de clientes (JPG, PNG, WebP o PDF, hasta 10 MB) |
  | `album-originales` | Privado | Originales y copia de 2048 px (hasta 25 MB) |
  | `album-vistas` | Privado | Vistas previas con marca de agua |
  | `videos` | Privado | MP4 o WebM (hasta 50 MB) |

- **Reservas:** un índice único en `bookings` permite un solo evento por día. La fecha queda retenida 30 minutos mientras se paga. Si el pago se anula o se rechaza, se libera, y queda confirmada cuando el pedido pasa a pagado. Cancelar el pedido también la libera.
- **Estados de pedido:** `pendiente_pago` → `pagado` → `en_produccion` → `listo_para_retiro` / `enviado` → `entregado`, o `cancelado`.

El modelo completo está en [docs/modelo-de-datos.md](docs/modelo-de-datos.md).

## Seguridad

- **RLS en todas las tablas.** El registro público está habilitado para cuentas de clientes, y el rol `admin` solo lo asigna `crear-admin`.
- **Autenticación en dos capas:**
  1. `src/proxy.ts` exige sesión en `/admin` y `/cuenta`.
  2. `requireAdmin()` (`src/lib/auth.ts`) verifica el rol en cada página y acción del panel.
- **Pedidos y pagos:** solo el servidor los crea y los marca como pagados. Un pedido queda pagado solo si Webpay lo aprueba y el monto coincide.
- **Álbumes privados:** el visitante no lee tablas ni archivos directamente. El servidor valida la clave, con un máximo de 10 intentos cada 10 minutos por IP, y entrega enlaces firmados temporales. Las copias con marca de agua se generan en el navegador del administrador al subir.
- **Videos:** `/v/<código>` es público para quien tenga el enlace, pero la tabla y los archivos no se pueden listar. El archivo se entrega con un enlace firmado de 4 horas, y las reproducciones se cuentan con un tope de 20 por IP cada 10 minutos.
- **Límites por IP** (tabla `request_log`, función `permitir`) en subidas de archivos, intentos de reserva, reintentos de pago, claves de álbum y reproducciones de video.
- **Cabeceras de seguridad:** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Permissions-Policy`. **No hay `Content-Security-Policy`.**

## Rendimiento

Cada viaje a Supabase cuesta unos 200 ms desde Chile, así que la regla es **no encadenar consultas que no dependen entre sí**.

- **Sesión:** se valida con `getClaims()` en vez de `getUser()`. Si el proyecto usa claves de firma asimétricas, la firma del JWT se verifica en el propio servidor, sin consultar a Supabase.
- **Panel:**
  - `requireAdmin()` usa `cache()` de React, así que el layout y la página comparten una sola verificación por solicitud.
  - Las páginas usan `leerComoAdmin()`, que lanza sus consultas al mismo tiempo que la verificación del rol. No se muestra nada hasta confirmar que es administrador, y RLS sigue protegiendo cada lectura.
- **Carrito:** `cotizar()` lee el catálogo, la comuna y el cupón en paralelo, y después revisa fechas y fotos también en paralelo.
- **Contenido público:** se lee con consultas en paralelo y `cache()` por solicitud. No hay caché entre solicitudes: los cambios del panel se ven de inmediato.
- **Navegación:** `src/app/admin/loading.tsx` muestra un esqueleto apenas se cambia de módulo.

Para medir tiempos reales, usar `npm run build && npm start`. En `npm run dev`, cada ruta se compila la primera vez que se abre.

## Pagos (Webpay Plus)

Implementado detrás de la interfaz `Pasarela` (`src/lib/pagos/`). En **integración** funciona sin configurar nada, con el comercio de prueba público de Transbank.

- **Retorno:** `/api/pagos/retorno`. Si la confirmación falla, el cliente ve "pago en revisión" y el pedido se puede verificar desde el panel.
- **Tarjetas de prueba** (no mueven dinero):

  | Tarjeta | Número | Resultado |
  |---|---|---|
  | VISA | `4051 8856 0044 6623`, CVV `123`, cualquier vencimiento futuro | Aprobada |
  | Mastercard | `5186 0595 5959 0568` | Rechazada |

  En el banco simulado se ingresa con RUT `11.111.111-1` y clave `123`.
- **Producción:** contratar Webpay Plus, definir `WEBPAY_ENV=produccion`, `WEBPAY_COMMERCE_CODE` y `WEBPAY_API_KEY`, y completar la validación que exige Transbank.

## Correo (Resend)

Se envían tres correos: confirmación de pedido al cliente, aviso de pedido pagado al administrador y cambios de estado. Para activarlos, crear una cuenta en Resend, verificar el dominio y definir `RESEND_API_KEY` y `RESEND_FROM`. Sin clave no se envía nada: el asunto solo se anota en la consola del servidor.

## Pruebas y calidad

```bash
npm run typecheck && npm run lint && npm test
```

- **Unitarias** (`src/lib/**/*.test.ts`): cálculo del carrito, precios, calendario, claves de álbum, videos, ajustes de contenido, contacto y SEO.
- **Permisos y pagos** (`tests/rls.test.ts`): verifican las políticas RLS y el flujo de pedidos contra una base real. **Solo corren con Supabase local** (`NEXT_PUBLIC_SUPABASE_URL` en `127.0.0.1` o `localhost`); con un proyecto en la nube se omiten.

## Despliegue en Vercel

> Estos pasos todavía no se han probado: aún no hay despliegue.

1. **Supabase:** crear el proyecto en la nube y ejecutar `supabase/crear-base.sql` en el SQL Editor, o bien `npx supabase link` y luego `npx supabase db push`. El seed (`supabase/seed.sql`) se carga aparte y trae contenido de muestra, así que después hay que borrar desde el panel lo que no corresponda.
2. **Auth:** activar el registro, idealmente con confirmación de correo y protección contra abuso.
3. **Vercel:** importar el repositorio y definir las [variables de entorno](#variables-de-entorno), con un `ALBUM_SECRET` distinto del local. `NEXT_PUBLIC_SITE_URL` tiene que existir **antes de compilar**: si cambia, hay que volver a desplegar.
4. **Administrador:** ejecutar `npm run crear-admin` con las variables del proyecto en la nube.

**Capacidad:** el plan gratuito de Supabase incluye 1 GB de almacenamiento, unas 100 fotos de 8 MB. Para eventos de 200 fotos se necesita el plan pagado. Además, los proyectos gratuitos **se pausan por inactividad** (ver [Solución de problemas](#solución-de-problemas)).

## Antes de publicar

- [ ] Nombre del fotógrafo y texto "Sobre mí" (panel → Contenido del inicio).
- [ ] Fotos propias en la portada, trabajos, eventos y servicios; después, quitar picsum.photos de `next.config.ts`.
- [ ] Borrar el evento, el video (`/v/demo01`) y el álbum de prueba.
- [ ] Reemplazar los precios de prueba y los costos de envío.
- [ ] Dominio y `NEXT_PUBLIC_SITE_URL` (recién entonces imprimir los códigos QR).
- [ ] Cuenta de Resend con el dominio verificado.
- [ ] Contrato de Webpay Plus y variables de producción.
- [ ] Plan de Supabase según la cantidad de fotos y videos.
- [ ] Evaluar una `Content-Security-Policy`.
- [ ] Probar en el sitio publicado, desde un teléfono, una compra, una reserva, un álbum y un QR.

## Estructura del proyecto

```
src/
├── app/
│   ├── (sitio)/        sitio público: inicio, trabajos, tienda, reservar, fotos, carrito, checkout, pedido y cuenta
│   ├── admin/          panel de administración
│   ├── api/            retorno de pagos y descarga de archivos privados
│   ├── ingresar/       ingreso y creación de cuenta
│   ├── v/              video que abre el QR
│   ├── sitemap.ts, robots.ts
│   └── globals.css     tokens de diseño y componentes base
├── components/         home, tienda, carrito, reservas, album, admin, ui (shadcn) y reactbits (código de terceros)
├── lib/
│   ├── supabase/       clientes de servidor (con sesión) y admin (clave secreta)
│   ├── auth.ts         requireAdmin y leerComoAdmin
│   ├── carrito/        cotización, acciones y tipos del carrito
│   ├── pedidos/        creación, pago y estados de pedidos
│   ├── pagos/          interfaz Pasarela e implementación Webpay
│   ├── albumes/        claves, sesiones y enlaces firmados
│   ├── video/          almacenamiento, subida y QR
│   ├── contenido/, tienda/, correo/
│   └── reservas*.ts, fechas.ts, dinero.ts, seo.ts
└── proxy.ts            middleware de sesión (Next.js 16 lo llama "proxy")
supabase/               migraciones, crear-base.sql, seed y configuración local
scripts/                crear-admin, album-prueba y generar-sql
tests/                  pruebas de RLS y pagos contra Supabase local
docs/                   manual de uso, modelo de datos y referencias de diseño
```

## Convenciones

- **Idioma:** los textos del sitio y el código de dominio están en español de Chile. No se inventan testimonios ni datos: lo que falta se marca como `[TEXTO PENDIENTE]`.
- **Next.js 16:** tiene cambios incompatibles con versiones anteriores. Antes de usar una API, revisar `node_modules/next/dist/docs/` (ver [AGENTS.md](AGENTS.md)).
- **Base de datos:** migraciones versionadas, RLS en toda tabla nueva y `crear-base.sql` regenerado en el mismo cambio.
- **Documentación:** cada cambio de funcionalidad actualiza en el mismo commit este README (incluido el changelog), [docs/MANUAL_DE_USO.md](docs/MANUAL_DE_USO.md) y [CLAUDE.md](CLAUDE.md).
- **Moneda y zona horaria:** CLP y `America/Santiago`.
- **Interfaz:** diseño mobile-first, imágenes con `next/image` (AVIF y WebP) y respeto de `prefers-reduced-motion`.

## Solución de problemas

| Síntoma | Causa | Solución |
|---|---|---|
| `npm start` falla con `EADDRINUSE :::3000` | Otro servidor, normalmente `npm run dev`, ocupa el puerto | Detenerlo con Ctrl+C, o usar otro puerto: `npm start -- -p 3001` |
| `npm start` no refleja los cambios | El servidor de producción usa el último build | Ejecutar `npm run build` antes de `npm start` |
| Todas las páginas dan 500 y la API responde `526: Invalid SSL certificate` | El proyecto de Supabase está pausado o se está restaurando | Dashboard → **Restore project** y esperar a que quede activo |
| "No pudimos ingresar" con un admin recién creado | `crear-admin` no cambia la clave de una cuenta que ya existía | Usar la clave original o restablecerla desde Supabase (Authentication → Users) |
| Error `Falta ALBUM_SECRET` en álbumes | Variable vacía o de menos de 32 caracteres | Definirla. Si ya hay álbumes, usar el mismo valor con que se crearon |
| `db:start` no funciona | Docker no está instalado o no está abierto | Abrir Docker Desktop, o usar la [opción B](#opción-b-supabase-en-la-nube) |

## Changelog

### Sin publicar (2026-12-17): rendimiento y documentación
- Cambiar de módulo en el panel es más rápido: la sesión se valida sin consultar a Supabase (`getClaims`) y el layout y la página comparten una sola verificación de administrador.
- Las páginas del panel leen sus datos al mismo tiempo que se verifica el rol (`leerComoAdmin` en `src/lib/auth.ts`); no muestran nada hasta confirmarlo.
- Al cambiar de módulo aparece al instante una pantalla de carga.
- Carrito: la cotización lee catálogo, comuna y cupón al mismo tiempo, y revisa fechas y fotos en paralelo.
- Checkout, Mi cuenta y el carrito guardado validan la sesión sin consultar a Supabase; el álbum privado lee sus fotos mientras valida la clave.
- Bloquear varios días, reordenar contenido, borrar fotos de álbum, iniciar el pago y los correos de pago confirmado hacen sus llamadas en paralelo.
- Detalle de pedido: los enlaces a los originales de las fotos se firman en una sola llamada.
- README reorganizado: arquitectura, seguridad, rendimiento, scripts, convenciones y solución de problemas.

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
