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
