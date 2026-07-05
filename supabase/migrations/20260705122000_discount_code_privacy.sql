-- Discount-code confidentiality: stop exposing the whole discount_codes table.
--
-- The original discount_codes_select_public policy (USING (true)) let anyone
-- with the public anon key dump every code — active, expired, private/targeted,
-- staff codes and all — via GET /rest/v1/discount_codes. Since the anon role
-- holds a broad table grant, RLS was the only boundary and it was wide open,
-- allowing enumeration and redemption of any active code at checkout.
--
-- Fix: remove public reads entirely and expose only the two narrow operations
-- the storefront actually needs through SECURITY DEFINER RPCs:
--   * get_welcome_offer()          — the single public welcome offer
--   * validate_discount_code(code) — look up ONE code by exact match
-- Neither allows listing the table, so codes can no longer be enumerated.

drop policy if exists discount_codes_select_public on public.discount_codes;

-- Public welcome offer for the newsletter popup: the first active,
-- once-per-customer code. Returns only the code + percentage, never the full
-- catalogue. SECURITY DEFINER to read past the now-closed SELECT policy.
create or replace function public.get_welcome_offer()
returns table (code text, discount_percent numeric)
language sql
security definer
stable
set search_path = public
as $$
  select code, discount_percent
  from public.discount_codes
  where once_per_customer = true and active = true
  order by created_at
  limit 1;
$$;

-- Validate a single discount code by exact match. Requires the caller to supply
-- the exact code, so it cannot be used to enumerate the table. Only active codes
-- are returned; the client derives the expired / min-subtotal messaging from the
-- returned row, and orders_before_insert re-derives the actual discount amount
-- server-side regardless of what the client does with this result.
create or replace function public.validate_discount_code(p_code text)
returns table (
  id                uuid,
  code              text,
  discount_percent  numeric,
  min_subtotal      numeric,
  expires_at        timestamptz,
  once_per_customer boolean
)
language sql
security definer
stable
set search_path = public
as $$
  select id, code, discount_percent, min_subtotal, expires_at, once_per_customer
  from public.discount_codes
  where code = upper(trim(p_code)) and active = true
  limit 1;
$$;

revoke all on function public.get_welcome_offer() from public;
revoke all on function public.validate_discount_code(text) from public;
grant execute on function public.get_welcome_offer() to anon, authenticated;
grant execute on function public.validate_discount_code(text) to anon, authenticated;
