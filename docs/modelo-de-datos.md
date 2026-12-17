# Fotos Akito: modelo de datos, carpetas y rutas (propuesta)

Convenciones: claves `uuid`, fechas `timestamptz`, dinero en **pesos enteros** (`integer`), días de reserva como `date` en America/Santiago. Todo lo que se muestra al público tiene `is_active` y, si se ordena, `sort_order`.

## 1. Relaciones principales

```mermaid
erDiagram
  categories ||--o{ products : agrupa
  products ||--o{ product_variants : tiene
  products ||--o{ product_images : tiene
  orders ||--|{ order_items : contiene
  orders ||--o{ payments : registra
  orders ||--o{ order_status_history : historial
  product_variants ||--o{ order_items : vendido_como
  order_items ||--o| bookings : reserva
  bookings ||--o| albums : entrega
  albums ||--o{ album_photos : contiene
  album_photos ||--o{ order_items : impresa_o_descargada
  carts ||--o{ cart_items : contiene
  coupons ||--o{ orders : descuenta
```

## 2. Tablas

### Usuarios y configuración
| Tabla | Campos principales |
|---|---|
| `profiles` | `id` (= usuario de Auth), `role` (`admin` / `cliente`), nombre, teléfono |
| `site_settings` | `key`, `value` (jsonb), `is_public`. Contacto, textos, "Sobre mí", correos, pasarela activa |

Las credenciales (pasarela, Resend) van en variables de entorno, no en la base de datos.

### Contenido del Home
| Tabla | Campos principales |
|---|---|
| `hero_slides` | imagen, texto alternativo (son las fotos del carrete) |
| `works` | imagen, título, categoría, destacado |
| `events` | imagen, título, fecha, descripción breve |
| `offerings` | título, descripción, imagen, producto enlazado |
| `social_links` | red, URL |

### Tienda
| Tabla | Campos principales |
|---|---|
| `categories` | nombre, `slug`, `kind`: `digital` / `impresion` / `pack` / `evento` |
| `products` | categoría, nombre, `slug`, descripción, `is_active`, `allows_design`, `options` (jsonb: tallas, colores), `deleted_at` |
| `product_images` | producto, imagen, orden |
| `product_variants` | producto, nombre, `pricing_mode`, `price_clp`, `quantity`, `min_quantity`, `photos_included`, `is_active` |

- `pricing_mode = fijo`: precio del pack o de la foto (10 llaveros, $25.000).
- `pricing_mode = por_unidad`: desde `min_quantity`, precio cada uno (sobre 30, $2.000 c/u).
- `pricing_mode = cotizar`: sin precio; muestra un botón de WhatsApp (sobre 100 llaveros).
- En eventos, cada variante es un tipo de evento con su precio por día y sus fotos incluidas (200 por defecto).

Así los packs de tu enunciado y los de los volantes se cargan desde el panel, sin tocar código.

### Reservas
| Tabla | Campos principales |
|---|---|
| `bookings` | `booking_date`, `order_item_id`, `status` (`retenida` / `confirmada` / `cancelada`), `hold_expires_at`. Tipo, lugar, horario y comentarios quedan en el ítem del pedido |
| `blocked_dates` | `date` (única), motivo |
| `extra_events` | día, nombre, horario, lugar, notas; solo administrador. El día deja de venderse |

**Sin dobles reservas:** índice único sobre `booking_date` para reservas retenidas o confirmadas, más un disparador que rechaza días bloqueados. Al ir a pagar, el día queda retenido 30 minutos; con el pago se confirma y, si no se paga, se libera. Supone **un solo evento por día**.

### Álbumes privados
| Tabla | Campos principales |
|---|---|
| `albums` | título, `code_hash`, `code_encrypted`, `expires_at`, `is_active`, `allow_download`, `booking_id`, nombre y correo del cliente |
| `album_photos` | álbum, ruta del original, ruta de la vista previa (con marca de agua), dimensiones, orden |
| `request_log` | clave de acción e IP, fecha (límite de intentos) |

La clave se busca por su huella (`code_hash`) y se guarda además cifrada, para que puedas verla y reenviarla.

### Carrito, pedidos y pagos
| Tabla | Campos principales |
|---|---|
| `carts`, `cart_items` | carrito de usuarios con cuenta: variante, cantidad, opciones, notas, diseño, foto de álbum, datos de reserva |
| `coupons` | código, tipo (`porcentaje` / `monto`), valor, mínimo, vigencia, máximo de usos |
| `shipping_zones` | región, comuna, costo |
| `orders` | número, usuario o datos de invitado, entrega, dirección, subtotal, envío, descuento, total, `status`, `public_token` |
| `order_items` | pedido, variante, **copia** del nombre y precio al comprar, cantidad, opciones, notas, diseño, foto de álbum |
| `order_status_history` | estado, fecha, quién |
| `payments` | pedido, proveedor, `provider_ref` (único), estado, monto, respuesta |

El carrito de invitados vive en `localStorage`. El servidor **recalcula todos los precios** al pagar; nunca usa los que envía el navegador.

### Videos
| Tabla | Campos principales |
|---|---|
| `videos` | `slug` (URL `/v/…`), título, descripción, `source` (`archivo` / `enlace`), `path` o `url` (YouTube o Vimeo), `is_active`, `views`, `qr_options` |

El QR apunta al `slug`, así que puedes reemplazar el video sin reimprimirlo. Límite propuesto: **50 MB** por video (máximo del plan gratuito de Supabase).

## 3. Archivos (Supabase Storage)
| Bucket | Acceso | Contenido |
|---|---|---|
| `publico` | lectura pública | Home y productos |
| `album-originales` | privado, URL firmada | fotos en alta |
| `album-vistas` | privado, URL firmada | reducidas con marca de agua |
| `disenos` | privado | logos e imágenes de clientes |
| `videos` | privado, URL firmada | videos |

## 4. Seguridad (RLS en todas las tablas)
- **Visitante:** lee solo contenido y productos activos.
- **Cliente con cuenta:** además, su perfil, carrito y pedidos.
- **Administrador:** todo, mediante la función `is_admin()`.
- **Solo el servidor:** álbumes por clave, pagos, creación de pedidos y reservas. Sin acceso directo desde el navegador.

## 5. Carpetas
```
src/
  app/
    (sitio)/        inicio, trabajos, tienda, reservar, carrito, checkout, fotos, cuenta
    v/[slug]/       reproductor del QR
    admin/          panel
    api/            webhooks y descargas
  components/       ui, home, tienda, carrito, album, admin, reactbits
  lib/
    supabase/       clientes de navegador, servidor y administrador
    pagos/          interfaz + proveedores
    video/          interfaz de almacenamiento
    correo/         plantillas y envío
    dinero.ts  fechas.ts  validaciones.ts
  proxy.ts          protege /admin y /cuenta
supabase/
  migrations/  seed.sql
docs/  tests/
```
Desde Next.js 16, el archivo que antes se llamaba `middleware.ts` es `proxy.ts`; cumple la misma función.

## 6. Rutas
| Ruta | Qué es |
|---|---|
| `/` | Inicio con el carrete |
| `/trabajos` | Galería |
| `/tienda`, `/tienda/[slug]` | Catálogo y producto |
| `/reservar` | Tipo de evento y calendario |
| `/carrito`, `/checkout` | Carrito y compra en pasos |
| `/checkout/exito`, `/fallido`, `/pendiente` | Resultado del pago |
| `/pedido/[token]` | Seguimiento para invitados |
| `/fotos`, `/fotos/album` | Ingreso de clave y álbum |
| `/v/[slug]` | Video del QR |
| `/ingresar`, `/cuenta` | Cuenta e historial |
| `/admin` | Dashboard |
| `/admin/contenido`, `/productos`, `/reservas`, `/albumes`, `/videos`, `/pedidos`, `/cupones`, `/configuracion` | Secciones del panel |
| `/api/pagos/webhook`, `/api/pagos/retorno` | Confirmación de pagos |

## 7. Decisiones que propongo (cámbialas si no calzan)
1. **Pago:** Webpay Plus primero, porque tiene un ambiente de pruebas con credenciales públicas y no necesitas cuenta para desarrollar. Mercado Pago se puede agregar después.
2. **Fotos digitales:** se compran desde el álbum privado del cliente (no desde el portafolio).
3. **Datos de ejemplo:** precios de tus volantes; lo que no aparece (poleras, gorros, digitales, eventos) queda marcado como precio de prueba.
4. **Reservas:** un evento por día, pago del 100 % al reservar.
