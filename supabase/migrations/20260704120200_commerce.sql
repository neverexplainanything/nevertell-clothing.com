-- Commerce: orders, addresses, discount codes, store settings, hero content.
-- Adds the signed-in-user cart + early-access-approval columns to profiles.

-- ─── profiles: cart + early access approval ──────────────────────────────────
alter table public.profiles
  add column if not exists cart jsonb,
  add column if not exists phone text not null default '',
  add column if not exists early_access_approved boolean not null default false;

-- The profiles_update_self policy lets a user update their own row, but RLS is
-- row-level (not column-level) — so without this a user could set is_admin=true
-- on themselves from the browser. Block changes to the privilege columns unless
-- the caller is an admin or the service role (auth.uid() is null under the
-- service key, which the admin panel uses server-side).
create or replace function public.guard_profile_privilege_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.is_admin is distinct from old.is_admin
       or new.early_access_approved is distinct from old.early_access_approved then
      raise exception 'not authorized to change privilege columns';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privilege_columns();

-- ─── orders ──────────────────────────────────────────────────────────────────
create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  -- Null for guest checkout; the unguessable id is the access token (see get_order).
  user_id          uuid references auth.users (id) on delete set null,
  email            text        not null,
  items            jsonb       not null,
  subtotal         numeric     not null check (subtotal >= 0),
  discount_code    text        not null default '',
  discount_amount  numeric     not null default 0,
  shipping_cost    numeric     not null default 0,
  tax_amount       numeric     not null default 0,
  status           text        not null default 'pending'
                     check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_status   text        not null default 'unpaid'
                     check (payment_status in ('unpaid', 'paid', 'failed')),
  payment_method   text        not null default '',
  payment_ref      text        not null default '',
  shipping_name    text        not null default '',
  shipping_address jsonb,
  billing_name     text        not null default '',
  billing_address  jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index orders_user_idx on public.orders (user_id, created_at desc);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

-- Owners (and admins) may list/read their own orders. Guest orders (user_id
-- null) are deliberately NOT selectable via RLS — that would let anyone dump
-- every guest order. They're fetched by exact id through get_order() below.
create policy orders_select_owner
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

-- Signed-in users insert orders owned by themselves; anon inserts guest orders
-- (user_id must be null). paymentStatus is client-reported for the mock gateway
-- only — a real gateway must set it server-side from a verified webhook.
create policy orders_insert
  on public.orders for insert
  with check (
    (auth.uid() is not null and auth.uid() = user_id)
    or (auth.uid() is null and user_id is null)
  );

-- Admins manage order lifecycle (status / tracking / payment). (Phase C UI.)
create policy orders_update_admin
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- Fetch a single order by its (unguessable) id — the guest order-confirmation
-- path. SECURITY DEFINER so it bypasses the owner-only SELECT policy, but it can
-- only ever return one row for an exact id, so no enumeration is possible. This
-- mirrors PocketBase's "view guest order by id" rule.
create or replace function public.get_order(p_id uuid)
returns setof public.orders
language sql
security definer
stable
set search_path = public
as $$
  select * from public.orders where id = p_id;
$$;

-- ─── addresses (address book) ────────────────────────────────────────────────
create table public.addresses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users (id) on delete cascade,
  label        text        not null default '',
  name         text        not null default '',
  line1        text        not null,
  line2        text        not null default '',
  city         text        not null default '',
  state        text        not null default '',
  postal_code  text        not null default '',
  country      text        not null default '',
  last_used_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index addresses_user_idx on public.addresses (user_id, last_used_at desc);

create trigger addresses_set_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

alter table public.addresses enable row level security;

create policy addresses_owner_all
  on public.addresses for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- ─── discount codes ──────────────────────────────────────────────────────────
create table public.discount_codes (
  id                uuid primary key default gen_random_uuid(),
  code              text        not null unique,
  discount_percent  numeric     not null check (discount_percent between 0 and 100),
  min_subtotal      numeric     not null default 0,
  expires_at        timestamptz,
  active            boolean     not null default true,
  once_per_customer boolean     not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger discount_codes_set_updated_at
  before update on public.discount_codes
  for each row execute function public.set_updated_at();

alter table public.discount_codes enable row level security;

-- Public read so checkout can validate a code and the newsletter popup can read
-- the welcome offer; admin-only writes.
create policy discount_codes_select_public
  on public.discount_codes for select
  using (true);

create policy discount_codes_write_admin
  on public.discount_codes for all
  using (public.is_admin())
  with check (public.is_admin());

-- Seed the memorable welcome offer (once-per-customer). Mirrors the PB seed.
insert into public.discount_codes (code, discount_percent, min_subtotal, active, once_per_customer)
values ('WELCOME10', 10, 0, true, true)
on conflict (code) do nothing;

-- ─── store settings (single row) ─────────────────────────────────────────────
create table public.store_settings (
  id                      uuid primary key default gen_random_uuid(),
  store_name              text        not null default 'Nevertell',
  support_email           text        not null default '',
  whatsapp_number         text        not null default '',
  press_contact_name      text        not null default '',
  press_contact_role      text        not null default '',
  press_contact_email     text        not null default '',
  press_contact_phone     text        not null default '',
  shipping_flat_rate      numeric     not null default 0,
  free_shipping_threshold numeric     not null default 0,
  tax_rate_percent        numeric     not null default 0,
  checkout_note           text        not null default '',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

alter table public.store_settings enable row level security;

create policy store_settings_select_public
  on public.store_settings for select
  using (true);

create policy store_settings_write_admin
  on public.store_settings for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.store_settings (store_name) values ('Nevertell');

-- ─── hero content (single row) ───────────────────────────────────────────────
create table public.hero_content (
  id          uuid primary key default gen_random_uuid(),
  eyebrow     text        not null default '',
  heading     text        not null default '',
  cta_label   text        not null default '',
  cta_href    text        not null default '',
  image       text        not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger hero_content_set_updated_at
  before update on public.hero_content
  for each row execute function public.set_updated_at();

alter table public.hero_content enable row level security;

create policy hero_content_select_public
  on public.hero_content for select
  using (true);

create policy hero_content_write_admin
  on public.hero_content for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.hero_content (eyebrow, heading, cta_label, cta_href, image)
values (
  'Spring 2026',
  'Never Explain Anything.',
  'Shop Now',
  '/products',
  'https://picsum.photos/seed/hero-fashion/1600/900'
);
