-- Return-request ownership gate (defense in depth).
--
-- return_requests_insert only checks user_id = auth.uid(); it never verifies
-- that order_id belongs to the caller. A user could file a return against an
-- order they don't own, and on admin approval return_requests_after_update
-- restocks that order's items and adjusts total_sold — corrupting inventory for
-- someone else's order. Order ids are unguessable UUIDs and approval is manual,
-- so this is hard to exploit, but the missing check is a real gap. Mirror the
-- reviews_before_insert purchase gate: enforce ownership in a BEFORE trigger.

create or replace function public.return_requests_guard_ownership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Admins (service role: auth.uid() is null) may act on any order.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if not exists (
    select 1 from public.orders o
    where o.id = new.order_id and o.user_id = auth.uid()
  ) then
    raise exception 'cannot open a return for an order you do not own';
  end if;
  return new;
end;
$$;

create trigger return_requests_guard_ownership
  before insert on public.return_requests
  for each row execute function public.return_requests_guard_ownership();
