-- Catalogue: categories + products, storage buckets, and public-read RLS.
--
-- Consolidates PocketBase's incremental product migrations (base fields, stock,
-- status, early access) into the final table shape. Public read; admin-only
-- writes via public.is_admin().

-- ─── categories ──────────────────────────────────────────────────────────────
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text        not null unique,
  name        text        not null,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy categories_select_public
  on public.categories for select
  using (true);

create policy categories_write_admin
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- ─── products ────────────────────────────────────────────────────────────────
create table public.products (
  id             uuid primary key default gen_random_uuid(),
  slug           text        not null unique,
  name           text        not null,
  price          numeric     not null check (price >= 0),
  original_price numeric     check (original_price >= 0),
  category       text        not null default '',
  subcategory    text        not null default '',
  image          text        not null default '',
  images         text[]      not null default '{}',
  description    text        not null default '',
  details        text[]      not null default '{}',
  sizes          text[]      not null default '{}',
  colors         text[]      not null default '{}',
  -- { "S": 4, "M": 0, ... }; null means stock isn't tracked for this product.
  stock_by_size  jsonb,
  featured       boolean     not null default false,
  is_new         boolean     not null default false,
  on_sale        boolean     not null default false,
  early_access   boolean     not null default false,
  -- '' (available) | 'preorder' | 'coming-soon'
  status         text        not null default '' check (status in ('', 'available', 'preorder', 'coming-soon')),
  release_date   date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index products_category_idx on public.products (category);
create index products_featured_idx on public.products (featured) where featured;
create index products_created_idx  on public.products (created_at desc);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy products_select_public
  on public.products for select
  using (true);

create policy products_write_admin
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- ─── storage buckets ─────────────────────────────────────────────────────────
-- Public read (catalogue imagery is public content); writes are admin-only,
-- enforced by policies on storage.objects. `media` covers hero + general uploads.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true),
       ('media', 'media', true)
on conflict (id) do nothing;

create policy "storage public read"
  on storage.objects for select
  using (bucket_id in ('product-images', 'media'));

create policy "storage admin write"
  on storage.objects for insert
  with check (bucket_id in ('product-images', 'media') and public.is_admin());

create policy "storage admin update"
  on storage.objects for update
  using (bucket_id in ('product-images', 'media') and public.is_admin());

create policy "storage admin delete"
  on storage.objects for delete
  using (bucket_id in ('product-images', 'media') and public.is_admin());
