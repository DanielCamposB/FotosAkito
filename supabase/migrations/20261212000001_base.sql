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
