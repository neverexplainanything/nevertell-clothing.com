-- Site access lock ("private storefront" gate).
--
-- Lets an admin put the whole storefront behind a shared password so only people
-- who know it can browse (soft pre-launch / members gate — not a hardened auth
-- boundary; admins and the /auth flow are always exempt so nobody gets locked
-- out of the panel).
--
-- Security shape mirrors the rest of the app: the secret never touches a
-- public-readable surface. The password_hash and the rotating unlock token live
-- in a table with RLS on and NO policies (so anon/authenticated can't read or
-- write it at all — invariant #1), and every access path goes through a
-- SECURITY DEFINER RPC that decides what to reveal:
--   * unlock_site(pw)         → the unlock token iff the password matches
--   * site_gate(token)        → boolean the proxy checks on each request
--   * admin_get_site_lock()   → { enabled, has_password } for the admin UI
--   * admin_set_site_lock(..) → configure enabled / rotate the password
-- The bcrypt hash is only ever compared inside the DB; it never leaves it.

-- ─── singleton config table ──────────────────────────────────────────────────
create table public.site_lock (
  id            boolean     primary key default true,
  enabled       boolean     not null default false,
  password_hash text,
  -- Rotated whenever the password changes, which instantly invalidates every
  -- previously issued unlock cookie.
  token         uuid        not null default gen_random_uuid(),
  updated_at    timestamptz not null default now(),
  constraint site_lock_singleton check (id)
);

create trigger site_lock_set_updated_at
  before update on public.site_lock
  for each row execute function public.set_updated_at();

-- RLS on, no policies: the table is fully closed to the API roles. Only the
-- SECURITY DEFINER functions below (which run as the owner) can touch it.
alter table public.site_lock enable row level security;

insert into public.site_lock (id, enabled) values (true, false);

-- ─── public: attempt an unlock ───────────────────────────────────────────────
-- Returns the current unlock token when the password matches, else null. The
-- caller stores the token in a cookie the proxy validates via site_gate().
create or replace function public.unlock_site(p_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  cfg public.site_lock;
begin
  select * into cfg from public.site_lock limit 1;
  if cfg is null or not cfg.enabled then
    return null;
  end if;
  if cfg.password_hash is null or cfg.password_hash = '' then
    return null;
  end if;
  if extensions.crypt(coalesce(p_password, ''), cfg.password_hash) = cfg.password_hash then
    return cfg.token::text;
  end if;
  return null;
end;
$$;

-- ─── proxy: is this request allowed through the gate? ────────────────────────
-- Open when the lock is disabled, always open for admins (so they can reach the
-- panel and manage the lock), otherwise open only with a matching unlock token.
create or replace function public.site_gate(p_token text default null)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  cfg public.site_lock;
begin
  select * into cfg from public.site_lock limit 1;
  if cfg is null or not cfg.enabled then
    return true;
  end if;
  if public.is_admin() then
    return true;
  end if;
  if p_token is not null and p_token = cfg.token::text then
    return true;
  end if;
  return false;
end;
$$;

-- ─── admin: read status (never leaks the hash) ───────────────────────────────
create or replace function public.admin_get_site_lock()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  cfg public.site_lock;
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;
  select * into cfg from public.site_lock limit 1;
  return jsonb_build_object(
    'enabled', coalesce(cfg.enabled, false),
    'hasPassword', (cfg.password_hash is not null and cfg.password_hash <> '')
  );
end;
$$;

-- ─── admin: configure the lock ───────────────────────────────────────────────
-- Set enabled on/off and, optionally, (re)set the shared password. Enabling
-- requires a password to exist. A new password rotates the token, revoking all
-- outstanding unlock cookies.
create or replace function public.admin_set_site_lock(
  p_enabled  boolean,
  p_password text default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  cfg          public.site_lock;
  has_password boolean;
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  select * into cfg from public.site_lock limit 1;
  has_password := cfg.password_hash is not null and cfg.password_hash <> '';

  if p_password is not null and length(trim(p_password)) > 0 then
    update public.site_lock
      set password_hash = extensions.crypt(p_password, extensions.gen_salt('bf')),
          token = gen_random_uuid()
      where id;
    has_password := true;
  end if;

  if p_enabled and not has_password then
    raise exception 'set a password before enabling the site lock';
  end if;

  update public.site_lock set enabled = p_enabled where id;
end;
$$;
