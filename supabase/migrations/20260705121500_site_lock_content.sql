-- Customisable copy for the /locked gate, so the lock screen can double as a
-- teaser ("coming soon", a campaign message, etc) instead of the fixed default.
--
-- Unlike the password, this text is meant to be seen by every visitor, so it's
-- exposed through a dedicated anon-callable RPC rather than by opening up the
-- otherwise-closed site_lock table. Empty means "use the app's default copy".

alter table public.site_lock
  add column heading text not null default '',
  add column message text not null default '';

-- ─── public: the gate copy to render ─────────────────────────────────────────
create or replace function public.get_site_lock_content()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object('heading', heading, 'message', message)
  from public.site_lock
  limit 1;
$$;

-- ─── admin: read status, now including the copy ──────────────────────────────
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
    'hasPassword', (cfg.password_hash is not null and cfg.password_hash <> ''),
    'heading', coalesce(cfg.heading, ''),
    'message', coalesce(cfg.message, '')
  );
end;
$$;

-- ─── admin: configure the lock, now including the copy ───────────────────────
-- Signature changes (adds p_heading / p_message), so drop the old one first.
-- null heading/message mean "leave unchanged"; pass '' to clear back to default.
drop function if exists public.admin_set_site_lock(boolean, text);

create or replace function public.admin_set_site_lock(
  p_enabled  boolean,
  p_password text default null,
  p_heading  text default null,
  p_message  text default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  cfg          public.site_lock;
  sets_pw      boolean;
  has_password boolean;
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  select * into cfg from public.site_lock limit 1;

  sets_pw := p_password is not null and length(trim(p_password)) > 0;
  has_password := (cfg.password_hash is not null and cfg.password_hash <> '') or sets_pw;

  if p_enabled and not has_password then
    raise exception 'set a password before enabling the site lock';
  end if;

  update public.site_lock set
    enabled = p_enabled,
    -- A new password rotates the token, revoking outstanding unlock cookies.
    password_hash = case when sets_pw
      then extensions.crypt(p_password, extensions.gen_salt('bf'))
      else password_hash end,
    token = case when sets_pw then gen_random_uuid() else token end,
    heading = coalesce(p_heading, heading),
    message = coalesce(p_message, message)
  where id;
end;
$$;
