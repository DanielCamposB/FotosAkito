-- Datos iniciales. Se puede ejecutar más de una vez sin duplicar.
-- Contacto y servicios salen de los volantes de Fotos Akito.
-- Las fotos (picsum.photos) y el evento son de MUESTRA: reemplazar desde el panel.

insert into public.site_settings (key, value, is_public) values
('contacto', '{
  "whatsapp": "+56994884052",
  "email": "fotosakito@gmail.com",
  "direccion": "El Manatí 240, Villa El Mar 1, Algarrobo"
}'::jsonb, true),
('portada', '{"titulo": "Inmortaliza\ntus momentos", "nombre": "[TEXTO PENDIENTE: nombre del fotógrafo]"}'::jsonb, true),
('sobre_mi', '{"titulo": "Sobre mí", "texto": "[TEXTO PENDIENTE: presentación del fotógrafo]", "image_path": "", "alt": ""}'::jsonb, true),
('secciones', '[
  {"id": "trabajos", "activa": true},
  {"id": "eventos", "activa": true},
  {"id": "ofrezco", "activa": true},
  {"id": "sobre_mi", "activa": true},
  {"id": "contacto", "activa": true}
]'::jsonb, true)
on conflict (key) do nothing;

insert into public.social_links (id, network, url, sort_order) values
('50000000-0000-0000-0000-000000000001', 'Instagram', 'https://www.instagram.com/fotosakito', 1),
('50000000-0000-0000-0000-000000000002', 'Facebook', 'https://www.facebook.com/fotosakito', 2)
on conflict (id) do nothing;

insert into public.hero_slides (id, image_path, alt, sort_order) values
  ('10000000-0000-0000-0000-000000000101', '/portada/atardecer.jpg', 'Atardecer en Algarrobo', 1),
  ('10000000-0000-0000-0000-000000000102', '/portada/muelle.jpg', 'Muelle de Algarrobo', 2),
  ('10000000-0000-0000-0000-000000000103', '/portada/el-canelo.jpg', 'Playa El Canelo', 3)
on conflict (id) do nothing;

insert into public.works (id, image_path, title, category, is_featured, sort_order)
select ('20000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid,
       'https://picsum.photos/id/' || foto || '/900/1125', 'Foto de muestra ' || n, 'Muestra', true, n
from unnest(array[1036, 1040, 1041, 1050, 1057, 1069]) with ordinality as t(foto, n)
on conflict (id) do nothing;

insert into public.events (id, image_path, title, event_date, description, sort_order) values
('30000000-0000-0000-0000-000000000001', 'https://picsum.photos/id/1019/1200/800',
 'Evento de muestra', date '2026-12-12', '[TEXTO PENDIENTE: descripción del evento]', 1)
on conflict (id) do nothing;

insert into public.offerings (id, title, description, sort_order) values
('40000000-0000-0000-0000-000000000001', 'Impresión de fotos', 'Desde 10x15 hasta 30x45.', 1),
('40000000-0000-0000-0000-000000000002', 'Packs de fotos con álbum', 'Tus fotos impresas y ordenadas en un álbum.', 2),
('40000000-0000-0000-0000-000000000003', 'Llaveros de ciprés', 'Grabados a láser con tu foto o diseño.', 3),
('40000000-0000-0000-0000-000000000004', 'Poleras y gorros', 'Estampados con tu diseño.', 4),
('40000000-0000-0000-0000-000000000005', 'Fotógrafo para eventos', 'Cobertura por día, con álbum digital incluido.', 5)
on conflict (id) do nothing;

-- Tienda: precios de los volantes; los marcados is_test_price son DE PRUEBA.
insert into public.categories (id, name, slug, kind, sort_order) values
('60000000-0000-0000-0000-000000000001', 'Fotos digitales', 'fotos-digitales', 'digital', 1),
('60000000-0000-0000-0000-000000000002', 'Fotos impresas', 'fotos-impresas', 'impresion', 2),
('60000000-0000-0000-0000-000000000003', 'Llaveros', 'llaveros', 'pack', 3),
('60000000-0000-0000-0000-000000000004', 'Poleras', 'poleras', 'pack', 4),
('60000000-0000-0000-0000-000000000005', 'Gorros', 'gorros', 'pack', 5),
('60000000-0000-0000-0000-000000000006', 'Álbumes', 'albumes', 'pack', 6),
('60000000-0000-0000-0000-000000000007', 'Eventos', 'eventos', 'evento', 7)
on conflict (id) do nothing;

insert into public.products (id, category_id, name, slug, description, allows_design, options, sort_order) values
('70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', 'Foto digital', 'foto-digital', 'Tu foto en archivo digital. Se elige desde tu álbum privado.', false, '{"tallas":[],"colores":[]}', 1),
('70000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000002', 'Foto impresa', 'foto-impresa', 'Impresión de tus fotos en distintos tamaños.', true, '{"tallas":[],"colores":[]}', 2),
('70000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000003', 'Llavero de ciprés grabado', 'llavero-cipres', 'Llavero de madera de ciprés grabado a láser con tu foto o diseño.', true, '{"tallas":[],"colores":[]}', 3),
('70000000-0000-0000-0000-000000000004', '60000000-0000-0000-0000-000000000004', 'Polera estampada', 'polera-estampada', 'Polera con tu diseño.', true, '{"tallas":["S","M","L","XL"],"colores":["Blanco","Negro"]}', 4),
('70000000-0000-0000-0000-000000000005', '60000000-0000-0000-0000-000000000005', 'Gorro personalizado', 'gorro-personalizado', 'Gorro con tu diseño.', true, '{"tallas":[],"colores":["Negro","Blanco"]}', 5),
('70000000-0000-0000-0000-000000000006', '60000000-0000-0000-0000-000000000006', 'Álbum con 100 fotos', 'album-100-fotos', 'Pack de 100 fotos impresas con su álbum.', true, '{"tallas":[],"colores":[]}', 6),
('70000000-0000-0000-0000-000000000007', '60000000-0000-0000-0000-000000000007', 'Fotógrafo para eventos', 'fotografo-eventos', 'Cobertura fotográfica por día, con álbum digital incluido.', false, '{"tallas":[],"colores":[]}', 7)
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, name, pricing_mode, price_clp, quantity, min_quantity, photos_included, is_test_price, sort_order) values
('80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'Resolución estándar', 'fijo', 2000, 1, null, null, true, 1),
('80000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', 'Alta resolución', 'fijo', 4000, 1, null, null, true, 2),
('80000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000002', '10x15', 'fijo', 1000, 1, null, null, false, 1),
('80000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000002', '13x18', 'fijo', 1500, 1, null, null, false, 2),
('80000000-0000-0000-0000-000000000005', '70000000-0000-0000-0000-000000000002', '15x20', 'fijo', 2000, 1, null, null, false, 3),
('80000000-0000-0000-0000-000000000006', '70000000-0000-0000-0000-000000000002', '20x30', 'fijo', 4000, 1, null, null, false, 4),
('80000000-0000-0000-0000-000000000007', '70000000-0000-0000-0000-000000000002', '30x40', 'fijo', 6000, 1, null, null, false, 5),
('80000000-0000-0000-0000-000000000008', '70000000-0000-0000-0000-000000000002', '30x45', 'fijo', 8000, 1, null, null, false, 6),
('80000000-0000-0000-0000-000000000009', '70000000-0000-0000-0000-000000000003', '1 unidad', 'fijo', 3500, 1, null, null, false, 1),
('80000000-0000-0000-0000-000000000010', '70000000-0000-0000-0000-000000000003', 'Pack de 10', 'fijo', 25000, 10, null, null, false, 2),
('80000000-0000-0000-0000-000000000011', '70000000-0000-0000-0000-000000000003', 'Pack de 20', 'fijo', 45000, 20, null, null, false, 3),
('80000000-0000-0000-0000-000000000012', '70000000-0000-0000-0000-000000000003', 'Más de 30', 'por_unidad', 2000, null, 31, null, false, 4),
('80000000-0000-0000-0000-000000000013', '70000000-0000-0000-0000-000000000003', 'Más de 100', 'cotizar', null, null, 101, null, false, 5),
('80000000-0000-0000-0000-000000000014', '70000000-0000-0000-0000-000000000004', '1 unidad', 'fijo', 8000, 1, null, null, true, 1),
('80000000-0000-0000-0000-000000000015', '70000000-0000-0000-0000-000000000004', 'Pack de 10', 'fijo', 70000, 10, null, null, true, 2),
('80000000-0000-0000-0000-000000000016', '70000000-0000-0000-0000-000000000005', '1 unidad', 'fijo', 6000, 1, null, null, true, 1),
('80000000-0000-0000-0000-000000000017', '70000000-0000-0000-0000-000000000005', 'Pack de 10', 'fijo', 50000, 10, null, null, true, 2),
('80000000-0000-0000-0000-000000000018', '70000000-0000-0000-0000-000000000006', 'Fotos 10x15', 'fijo', 40000, 1, null, 100, false, 1),
('80000000-0000-0000-0000-000000000019', '70000000-0000-0000-0000-000000000006', 'Fotos 13x18', 'fijo', 52000, 1, null, 100, false, 2),
('80000000-0000-0000-0000-000000000020', '70000000-0000-0000-0000-000000000006', 'Fotos 15x20', 'fijo', 65000, 1, null, 100, false, 3),
('80000000-0000-0000-0000-000000000021', '70000000-0000-0000-0000-000000000007', 'Matrimonio', 'fijo', 250000, 1, null, 200, true, 1),
('80000000-0000-0000-0000-000000000022', '70000000-0000-0000-0000-000000000007', 'Cumpleaños', 'fijo', 120000, 1, null, 200, true, 2),
('80000000-0000-0000-0000-000000000023', '70000000-0000-0000-0000-000000000007', 'Otro evento', 'cotizar', null, 1, null, 200, false, 3)
on conflict (id) do nothing;

-- Enlaza "Qué ofrezco" con su producto.
update public.offerings o set product_id = v.producto::uuid from (values
('40000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000002'),
('40000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000006'),
('40000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000003'),
('40000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000004'),
('40000000-0000-0000-0000-000000000005', '70000000-0000-0000-0000-000000000007')
) as v(servicio, producto)
where o.id = v.servicio::uuid and o.product_id is null;

-- Costos de envío DE PRUEBA: reemplazar desde Configuración.
insert into public.shipping_zones (id, comuna, cost, is_test_price, sort_order) values
('90000000-0000-0000-0000-000000000001', 'Algarrobo', 3000, true, 1),
('90000000-0000-0000-0000-000000000002', 'El Quisco', 4000, true, 2),
('90000000-0000-0000-0000-000000000003', 'El Tabo', 4500, true, 3),
('90000000-0000-0000-0000-000000000004', 'Casablanca', 5000, true, 4)
on conflict (id) do nothing;

-- La foto digital estándar entrega la copia reducida.
update public.product_variants set full_resolution = false where id = '80000000-0000-0000-0000-000000000001';

-- Video de muestra con QR en /v/demo01 (Big Buck Bunny, película libre de Blender). Reemplazar desde el panel.
insert into public.videos (slug, title, description, source, url) values
('demo01', 'Video de muestra', 'Reemplázalo por un video tuyo desde el panel.', 'enlace', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')
on conflict (slug) do nothing;
