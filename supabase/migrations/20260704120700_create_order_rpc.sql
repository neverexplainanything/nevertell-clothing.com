-- Guest checkout can't use INSERT ... RETURNING: PostgREST's return=representation
-- needs a SELECT policy, and guests deliberately can't SELECT orders (no listable
-- surface). This SECURITY DEFINER RPC inserts the order and returns it, so the
-- confirmation page gets its row back without opening up guest SELECT.
--
-- user_id is set from auth.uid() here — never from the client — so a guest order
-- is always user_id NULL and an authed order is always the caller's. The
-- orders_before_insert trigger still runs (reprice / discount / stock guard).
create or replace function public.create_order(payload jsonb)
returns setof public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  insert into public.orders (
    user_id, email, items, subtotal, discount_code, discount_amount,
    shipping_cost, tax_amount, payment_status, payment_method, payment_ref,
    shipping_name, shipping_address, billing_name, billing_address
  ) values (
    auth.uid(),
    payload ->> 'email',
    coalesce(payload -> 'items', '[]'::jsonb),
    coalesce((payload ->> 'subtotal')::numeric, 0),
    coalesce(payload ->> 'discount_code', ''),
    coalesce((payload ->> 'discount_amount')::numeric, 0),
    coalesce((payload ->> 'shipping_cost')::numeric, 0),
    coalesce((payload ->> 'tax_amount')::numeric, 0),
    coalesce(payload ->> 'payment_status', 'unpaid'),
    coalesce(payload ->> 'payment_method', ''),
    coalesce(payload ->> 'payment_ref', ''),
    coalesce(payload ->> 'shipping_name', ''),
    payload -> 'shipping_address',
    coalesce(payload ->> 'billing_name', ''),
    payload -> 'billing_address'
  )
  returning id into new_id;

  return query select * from public.orders where id = new_id;
end;
$$;
