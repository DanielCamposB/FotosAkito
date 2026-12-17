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
