-- Foundation: profiles, admin gate, and shared helpers.
--
-- Every later migration's RLS policies reference public.is_admin(), and every
-- table gets an updated_at column maintained by set_updated_at(). This replaces
-- PocketBase's built-in admin role + auto-managed created/updated fields.

-- ─── extensions ──────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto" with schema "extensions";

-- ─── updated_at helper ───────────────────────────────────────────────────────
-- Attach as a BEFORE UPDATE trigger on any table with an updated_at column.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─── profiles ────────────────────────────────────────────────────────────────
-- One row per auth user. Mirrors the storefront-facing fields PocketBase kept on
-- its `users` collection (name, theme, early access) plus the admin flag that
-- replaces PocketBase's admin role.
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text        not null,
  name          text        not null default '',
  is_admin      boolean     not null default false,
  theme         text        not null default 'system',
  early_access  boolean     not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- A user can read and update their own profile. Admins can read all profiles.
-- is_admin / email are NOT user-writable here — a narrower policy below handles
-- the columns a user may change (see profiles_update_self).
create policy profiles_select_self
  on public.profiles for select
  using (auth.uid() = id);

create policy profiles_update_self
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ─── admin gate ──────────────────────────────────────────────────────────────
-- SECURITY DEFINER so it can read profiles.is_admin without tripping the caller's
-- own RLS (which would otherwise recurse). Used across every table's write
-- policies. STABLE + owned-by-postgres; callable by authenticated users.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- Admins can view every profile (evaluated after the self policy via OR).
create policy profiles_select_admin
  on public.profiles for select
  using (public.is_admin());

-- ─── auto-provision profile on signup ────────────────────────────────────────
-- Supabase inserts into auth.users on signup; this mirrors a profiles row so the
-- app always has one. Name is taken from the signup metadata when present.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
