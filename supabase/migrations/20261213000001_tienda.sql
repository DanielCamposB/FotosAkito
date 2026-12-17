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
