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
