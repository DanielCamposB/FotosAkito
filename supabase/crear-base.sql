-- Fotos Akito: estructura completa de la base de datos.
-- ARCHIVO GENERADO con `npm run db:script` a partir de supabase/migrations: no lo edites.
-- Para un proyecto de Supabase NUEVO: SQL Editor, pegar todo y Run. Después, supabase/seed.sql.
-- Va en una transacción: si algo falla, no queda nada a medias.

begin;

-- ===== 20261212000001_base.sql =====
-- Fase 1: perfiles, roles y configuración del sitio.

create type public.user_role as enum ('admin', 'cliente');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'cliente',
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

-- security definer: consulta profiles sin quedar atrapada en sus propias políticas.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger site_settings_touch
  before update on public.site_settings
  for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;

-- Privilegios mínimos; las políticas filtran además fila por fila.
revoke all on public.profiles, public.site_settings from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated; -- nunca "role"
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
grant all on public.profiles, public.site_settings to service_role;

create policy "perfil propio o admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "editar perfil propio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "lectura de ajustes publicos" on public.site_settings
  for select to anon, authenticated
  using (is_public or public.is_admin());

create policy "admin crea ajustes" on public.site_settings
  for insert to authenticated with check (public.is_admin());
create policy "admin edita ajustes" on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin borra ajustes" on public.site_settings
  for delete to authenticated using (public.is_admin());

-- ===== 20261212000002_contenido.sql =====
-- Fase 2: contenido del inicio y almacenamiento de imágenes públicas.

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.works (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  title text not null,
  category text not null default '',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  title text not null,
  event_date date not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.offerings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  network text not null,
  url text not null check (url like 'https://%'),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['hero_slides', 'works', 'events', 'offerings', 'social_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy "lectura de activos" on public.%I for select to anon, authenticated using (is_active or public.is_admin())', t);
    execute format('create policy "admin crea" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admin edita" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin borra" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- Lectura por URL pública; subir, reemplazar y borrar solo el administrador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publico', 'publico', true, 3145728, array['image/webp', 'image/jpeg']);

create policy "publico: admin" on storage.objects
  for all to authenticated
  using (bucket_id = 'publico' and public.is_admin())
  with check (bucket_id = 'publico' and public.is_admin());

-- ===== 20261213000001_tienda.sql =====
-- Fase 3: categorías, productos, fotos y variantes.

create type public.category_kind as enum ('digital', 'impresion', 'pack', 'evento');
create type public.pricing_mode as enum ('fijo', 'por_unidad', 'cotizar');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  kind public.category_kind not null default 'pack',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null default '',
  allows_design boolean not null default false,
  options jsonb not null default '{"tallas": [], "colores": []}'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.products (category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  image_path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.product_images (product_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  pricing_mode public.pricing_mode not null default 'fijo',
  price_clp integer check (price_clp >= 0),
  quantity integer check (quantity > 0),
  min_quantity integer check (min_quantity > 0),
  photos_included integer check (photos_included > 0),
  is_test_price boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (pricing_mode = 'cotizar' or price_clp is not null),
  check (pricing_mode <> 'por_unidad' or min_quantity is not null)
);
create index on public.product_variants (product_id);

alter table public.offerings add column product_id uuid references public.products (id) on delete set null;

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'product_images', 'product_variants'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy "admin crea" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admin edita" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin borra" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

create policy "lectura de activas" on public.categories
  for select to anon, authenticated using (is_active or public.is_admin());

create policy "lectura de activos" on public.products
  for select to anon, authenticated using (
    public.is_admin() or (
      is_active and deleted_at is null
      and exists (select 1 from public.categories c where c.id = category_id and c.is_active)
    )
  );

-- La subconsulta pasa por las políticas de products: oculto el producto, ocultas sus fotos y precios.
create policy "lectura de activas" on public.product_images
  for select to anon, authenticated using (
    public.is_admin() or (is_active and exists (select 1 from public.products p where p.id = product_id))
  );
create policy "lectura de activas" on public.product_variants
  for select to anon, authenticated using (
    public.is_admin() or (is_active and exists (select 1 from public.products p where p.id = product_id))
  );

-- ===== 20261213000002_pedidos.sql =====
-- Fase 4: cupones, envíos, carritos, pedidos y pagos.

create type public.order_status as enum
  ('pendiente_pago', 'pagado', 'en_produccion', 'listo_para_retiro', 'enviado', 'entregado', 'cancelado');

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  kind text not null check (kind in ('porcentaje', 'monto')),
  value integer not null check (value > 0),
  min_total integer not null default 0 check (min_total >= 0),
  max_uses integer check (max_uses > 0),
  uses integer not null default 0,
  ends_at date,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'porcentaje' or value <= 100)
);

create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  comuna text not null,
  cost integer not null check (cost >= 0),
  is_test_price boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.carts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  items jsonb not null default '[]'::jsonb check (pg_column_size(items) < 100000),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  public_token uuid not null unique default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  delivery text not null check (delivery in ('retiro', 'envio')),
  address text not null default '',
  comuna text not null default '',
  notes text not null default '',
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  discount integer not null check (discount >= 0),
  total integer not null check (total > 0),
  coupon_code text,
  status public.order_status not null default 'pendiente_pago',
  created_at timestamptz not null default now()
);
create index on public.orders (user_id);
create index on public.orders (status, created_at desc);

-- Copia del nombre y precio al comprar: cambiar el catálogo no altera pedidos antiguos.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  variant_name text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  options jsonb not null default '{}'::jsonb,
  notes text not null default '',
  files jsonb not null default '[]'::jsonb
);
create index on public.order_items (order_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  changed_at timestamptz not null default now(),
  changed_by uuid
);
create index on public.order_status_history (order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null,
  provider_ref text not null unique,
  buy_order text not null,
  status text not null default 'iniciado' check (status in ('iniciado', 'autorizado', 'rechazado', 'anulado')),
  amount integer not null,
  response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.payments (order_id);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

create function public.registrar_estado() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, (select auth.uid()));
  end if;
  return new;
end;
$$;
create trigger orders_historial after insert or update on public.orders
  for each row execute function public.registrar_estado();

-- Confirma un pago una sola vez, aunque el navegador vuelva dos veces.
create function public.confirmar_pago(p_ref text, p_aprobado boolean, p_monto integer, p_respuesta jsonb)
returns table (pedido uuid, recien_pagado boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  pago public.payments;
  cambiadas integer;
begin
  select * into pago from public.payments where provider_ref = p_ref for update;
  if not found then return; end if;
  if pago.status = 'autorizado' then
    return query select pago.order_id, false;
    return;
  end if;

  p_aprobado := p_aprobado and p_monto = pago.amount;
  update public.payments
     set status = case when p_aprobado then 'autorizado' else 'rechazado' end, response = p_respuesta
   where id = pago.id;

  cambiadas := 0;
  if p_aprobado then
    update public.orders set status = 'pagado' where id = pago.order_id and status = 'pendiente_pago';
    get diagnostics cambiadas = row_count;
    if cambiadas > 0 then
      update public.coupons c set uses = uses + 1
        from public.orders o where o.id = pago.order_id and c.code = o.coupon_code;
    end if;
  end if;
  return query select pago.order_id, cambiadas > 0;
end;
$$;

-- Límite de frecuencia para acciones abiertas a visitantes (subida de archivos).
create table public.request_log (
  key text not null,
  created_at timestamptz not null default now()
);
create index on public.request_log (key, created_at);

create function public.permitir(p_key text, p_max integer, p_minutos integer) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.request_log where created_at < now() - interval '1 day';
  if (select count(*) from public.request_log
       where key = p_key and created_at > now() - make_interval(mins => p_minutos)) >= p_max then
    return false;
  end if;
  insert into public.request_log (key) values (p_key);
  return true;
end;
$$;

revoke all on function public.confirmar_pago(text, boolean, integer, jsonb), public.permitir(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.confirmar_pago(text, boolean, integer, jsonb), public.permitir(text, integer, integer)
  to service_role;

do $$
declare t text;
begin
  foreach t in array array['coupons', 'shipping_zones', 'carts', 'orders', 'order_items', 'order_status_history', 'payments', 'request_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['coupons', 'shipping_zones'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admin crea" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admin edita" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin borra" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- Los cupones no se publican: el servidor los valida.
create policy "solo admin" on public.coupons for select to authenticated using (public.is_admin());
grant select on public.shipping_zones to anon;
create policy "zonas activas" on public.shipping_zones
  for select to anon, authenticated using (is_active or public.is_admin());

grant select, insert, update, delete on public.carts to authenticated;
create policy "carrito propio" on public.carts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Pedidos y pagos los crea solo el servidor. El administrador cambia únicamente el estado.
grant select on public.orders, public.order_items, public.order_status_history, public.payments to authenticated;
grant update (status) on public.orders to authenticated;
create policy "pedidos propios o admin" on public.orders
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "admin cambia estado" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "detalle de pedidos visibles" on public.order_items
  for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "historial de pedidos visibles" on public.order_status_history
  for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "pagos solo admin" on public.payments for select to authenticated using (public.is_admin());

-- Diseños y fotos de clientes: privados. Se suben con URL firmada creada por el servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('disenos', 'disenos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
create policy "disenos: admin lee" on storage.objects
  for select to authenticated using (bucket_id = 'disenos' and public.is_admin());

-- ===== 20261213000003_reservas.sql =====
-- Fase 5: reservas con calendario. Un evento por día.

create type public.booking_status as enum ('retenida', 'confirmada', 'cancelada');

-- El lugar, horario y comentarios quedan en el detalle del pedido (order_items).
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_date date not null,
  order_item_id uuid not null unique references public.order_items (id) on delete cascade,
  status public.booking_status not null default 'retenida',
  hold_expires_at timestamptz,
  created_at timestamptz not null default now()
);
-- La restricción que impide las dobles reservas.
create unique index bookings_un_evento_por_dia on public.bookings (booking_date) where status <> 'cancelada';

create table public.blocked_dates (
  day date primary key,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create function public.hoy_chile() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'America/Santiago')::date $$;

-- El candado por día evita que se reserve y se bloquee la misma fecha a la vez.
create function public.revisar_reserva() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'cancelada' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('dia:' || new.booking_date));
  if exists (select 1 from public.blocked_dates where day = new.booking_date) then
    raise exception 'fecha no disponible';
  end if;
  if new.status = 'retenida' and new.booking_date <= public.hoy_chile() then
    raise exception 'fecha no disponible';
  end if;
  return new;
end;
$$;
create trigger bookings_revisar before insert or update on public.bookings
  for each row execute function public.revisar_reserva();

create function public.revisar_bloqueo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('dia:' || new.day));
  if exists (
    select 1 from public.bookings where booking_date = new.day
     and (status = 'confirmada' or (status = 'retenida' and hold_expires_at > now()))
  ) then
    raise exception 'ese día tiene una reserva';
  end if;
  return new;
end;
$$;
create trigger blocked_revisar before insert or update on public.blocked_dates
  for each row execute function public.revisar_bloqueo();

create function public.liberar_vencidas(p_fecha date) returns void
language sql security definer set search_path = ''
as $$
  update public.bookings set status = 'cancelada'
   where booking_date = p_fecha and status = 'retenida' and hold_expires_at < now();
$$;

-- Retiene el día 30 minutos mientras se paga. Falla si ya está tomado o bloqueado.
create function public.retener_fecha(p_item uuid, p_fecha date) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.liberar_vencidas(p_fecha);
  insert into public.bookings (booking_date, order_item_id, hold_expires_at)
  values (p_fecha, p_item, now() + interval '30 minutes');
end;
$$;

-- Antes de cada intento de pago: renueva la retención. Devuelve false si otra persona tomó el día.
create function public.renovar_reservas(p_pedido uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare r record;
begin
  for r in
    select b.id, b.booking_date from public.bookings b
      join public.order_items i on i.id = b.order_item_id
     where i.order_id = p_pedido and b.status <> 'confirmada'
  loop
    perform public.liberar_vencidas(r.booking_date);
    begin
      update public.bookings set status = 'retenida', hold_expires_at = now() + interval '30 minutes' where id = r.id;
    exception when others then
      return false;
    end;
  end loop;
  return true;
end;
$$;

-- Pago anulado o rechazado: el día vuelve a quedar libre.
create function public.liberar_reservas(p_pedido uuid) returns void
language sql security definer set search_path = ''
as $$
  update public.bookings b set status = 'cancelada'
    from public.order_items i
   where i.id = b.order_item_id and i.order_id = p_pedido and b.status = 'retenida';
$$;

-- El estado del pedido manda: pagado confirma la reserva, cancelado la libera.
create function public.sincronizar_reservas() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare r record;
begin
  if new.status = 'cancelado' then
    update public.bookings b set status = 'cancelada'
      from public.order_items i where i.id = b.order_item_id and i.order_id = new.id;
  elsif new.status <> 'pendiente_pago' then
    for r in
      select b.id, b.booking_date from public.bookings b
        join public.order_items i on i.id = b.order_item_id
       where i.order_id = new.id and b.status <> 'confirmada'
    loop
      perform public.liberar_vencidas(r.booking_date);
      begin
        update public.bookings set status = 'confirmada', hold_expires_at = null where id = r.id;
      exception when others then
        -- El pago no se pierde; el panel avisa que este pedido quedó sin fecha.
        null;
      end;
    end loop;
  end if;
  return new;
end;
$$;
create trigger orders_reservas after update of status on public.orders
  for each row when (old.status is distinct from new.status) execute function public.sincronizar_reservas();

-- Lo único público: qué días no están disponibles, sin datos de nadie.
create function public.dias_ocupados(p_desde date, p_hasta date) returns setof date
language sql stable security definer set search_path = ''
as $$
  select day from public.blocked_dates where day between p_desde and p_hasta
  union
  select booking_date from public.bookings
   where booking_date between p_desde and p_hasta
     and (status = 'confirmada' or (status = 'retenida' and hold_expires_at > now()));
$$;

revoke all on function public.liberar_vencidas(date), public.retener_fecha(uuid, date),
  public.renovar_reservas(uuid), public.liberar_reservas(uuid) from public, anon, authenticated;
grant execute on function public.retener_fecha(uuid, date), public.renovar_reservas(uuid), public.liberar_reservas(uuid)
  to service_role;
grant execute on function public.dias_ocupados(date, date), public.hoy_chile() to anon, authenticated, service_role;

alter table public.bookings enable row level security;
alter table public.blocked_dates enable row level security;
revoke all on public.bookings, public.blocked_dates from anon, authenticated;
grant all on public.bookings, public.blocked_dates to service_role;
grant select on public.bookings to authenticated;
create policy "solo admin" on public.bookings for select to authenticated using (public.is_admin());
grant select, insert, delete on public.blocked_dates to authenticated;
create policy "admin lee" on public.blocked_dates for select to authenticated using (public.is_admin());
create policy "admin bloquea" on public.blocked_dates for insert to authenticated with check (public.is_admin());
create policy "admin desbloquea" on public.blocked_dates for delete to authenticated using (public.is_admin());

-- ===== 20261213000004_albumes.sql =====
-- Fase 6: álbumes privados con clave.

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  -- La clave se busca por su huella y se guarda cifrada para poder verla y reenviarla.
  code_hash text not null unique,
  code_encrypted text not null,
  expires_at date,
  allow_download boolean not null default false,
  is_active boolean not null default true,
  booking_id uuid references public.bookings (id) on delete set null,
  client_name text not null default '',
  client_email text not null default '',
  created_at timestamptz not null default now()
);

create table public.album_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums (id) on delete cascade,
  name text not null,
  original_path text not null,
  standard_path text not null,
  preview_path text not null,
  created_at timestamptz not null default now()
);
create index on public.album_photos (album_id, name);

-- Qué archivo se entrega al comprar una foto digital.
alter table public.product_variants add column full_resolution boolean not null default true;
update public.product_variants set full_resolution = false where id = '80000000-0000-0000-0000-000000000001';

alter table public.order_items add column album_photo_id uuid references public.album_photos (id) on delete set null;
create index on public.order_items (album_photo_id);

alter table public.albums enable row level security;
alter table public.album_photos enable row level security;
revoke all on public.albums, public.album_photos from anon, authenticated;
grant all on public.albums, public.album_photos to service_role;
-- Los visitantes no leen estas tablas: el servidor revisa la clave y entrega enlaces temporales.
grant select, insert, update, delete on public.albums, public.album_photos to authenticated;
create policy "solo admin" on public.albums for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "solo admin" on public.album_photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('album-originales', 'album-originales', false, 26214400, array['image/jpeg', 'image/png', 'image/webp']),
  ('album-vistas', 'album-vistas', false, 2097152, array['image/jpeg', 'image/webp']);
create policy "albumes: admin" on storage.objects for all to authenticated
  using (bucket_id in ('album-originales', 'album-vistas') and public.is_admin())
  with check (bucket_id in ('album-originales', 'album-vistas') and public.is_admin());

-- ===== 20261214000001_videos.sql =====
-- Fase 7: videos con QR.

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  -- Va en la URL /v/… que se imprime en el QR: no cambia al reemplazar el video.
  slug text not null unique check (slug ~ '^[a-z0-9]{4,12}$'),
  title text not null,
  description text not null default '',
  source text not null check (source in ('archivo', 'enlace')),
  path text,
  url text,
  is_active boolean not null default true,
  views integer not null default 0,
  qr_options jsonb not null default '{}',
  created_at timestamptz not null default now(),
  check ((source = 'archivo' and path is not null and url is null) or (source = 'enlace' and url is not null and path is null))
);

alter table public.videos enable row level security;
revoke all on public.videos from anon, authenticated;
grant all on public.videos to service_role;
-- Los visitantes no leen la tabla (podrían listar videos de otros): el servidor busca por slug.
grant select, insert, update, delete on public.videos to authenticated;
create policy "solo admin" on public.videos for all to authenticated using (public.is_admin()) with check (public.is_admin());

create function public.contar_vista(p_slug text) returns void
language sql security definer set search_path = ''
as $$ update public.videos set views = views + 1 where slug = p_slug and is_active $$;
revoke all on function public.contar_vista(text) from public, anon, authenticated;
grant execute on function public.contar_vista(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('videos', 'videos', false, 52428800, array['video/mp4', 'video/webm']);
create policy "videos: admin" on storage.objects for all to authenticated
  using (bucket_id = 'videos' and public.is_admin())
  with check (bucket_id = 'videos' and public.is_admin());

-- ===== 20261214000002_eventos_propios.sql =====
-- Eventos que el administrador anota a mano, incluso en días que ya tienen una reserva.
-- La tienda sigue vendiendo un solo evento por día: un día con evento propio deja de ofrecerse.

create table public.extra_events (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  title text not null check (char_length(title) between 1 and 100),
  hours text not null default '' check (char_length(hours) <= 100),
  place text not null default '' check (char_length(place) <= 200),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index extra_events_day on public.extra_events (day);

alter table public.extra_events enable row level security;
revoke all on public.extra_events from anon, authenticated;
grant all on public.extra_events to service_role;
grant select, insert, delete on public.extra_events to authenticated;
create policy "admin lee" on public.extra_events for select to authenticated using (public.is_admin());
create policy "admin agrega" on public.extra_events for insert to authenticated with check (public.is_admin());
create policy "admin borra" on public.extra_events for delete to authenticated using (public.is_admin());

create or replace function public.revisar_reserva() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'cancelada' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('dia:' || new.booking_date));
  if exists (select 1 from public.blocked_dates where day = new.booking_date) then
    raise exception 'fecha no disponible';
  end if;
  if new.status = 'retenida' and (
    new.booking_date <= public.hoy_chile()
    or exists (select 1 from public.extra_events where day = new.booking_date)
  ) then
    raise exception 'fecha no disponible';
  end if;
  return new;
end;
$$;

create or replace function public.dias_ocupados(p_desde date, p_hasta date) returns setof date
language sql stable security definer set search_path = ''
as $$
  select day from public.blocked_dates where day between p_desde and p_hasta
  union
  select day from public.extra_events where day between p_desde and p_hasta
  union
  select booking_date from public.bookings
   where booking_date between p_desde and p_hasta
     and (status = 'confirmada' or (status = 'retenida' and hold_expires_at > now()));
$$;

-- Deja anotadas las migraciones para que `supabase db push` no las repita.
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
insert into supabase_migrations.schema_migrations (version, name) values
('20261212000001', 'base'),
('20261212000002', 'contenido'),
('20261213000001', 'tienda'),
('20261213000002', 'pedidos'),
('20261213000003', 'reservas'),
('20261213000004', 'albumes'),
('20261214000001', 'videos'),
('20261214000002', 'eventos_propios')
on conflict (version) do nothing;

commit;
