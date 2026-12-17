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
