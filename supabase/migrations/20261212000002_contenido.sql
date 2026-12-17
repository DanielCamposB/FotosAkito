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
