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
