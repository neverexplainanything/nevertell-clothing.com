-- Adds a maintained best-selling counter to products so the storefront can
-- offer a "Best selling" sort. `total_sold` shadows the stock adjustments: the
-- same events that draw inventory down on a sale bump it up, and the cancel /
-- return restocks bring it back down. Like stock and order totals, it's owned
-- by triggers — never trusted from the client.

alter table public.products
  add column if not exists total_sold integer not null default 0;

create index if not exists products_total_sold_idx
  on public.products (total_sold desc);

-- Applies a signed sold-count delta for each line of an order's items, using
-- the SAME sign convention as adjust_order_stock so call sites can pass the
-- identical sign: p_stock_sign = -1 (sell) INCREASES total_sold, +1 (restock)
-- DECREASES it. Unlike stock, this counts every line — untracked products and
-- sizes included — since "units sold" isn't gated on inventory tracking.
-- total_sold is floored at 0.
create or replace function public.adjust_order_sold(p_items jsonb, p_stock_sign int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item  jsonb;
  v_pid uuid;
  v_qty int;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return;
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    begin
      v_pid := (item ->> 'productId')::uuid;
    exception when others then
      continue;
    end;
    v_qty := coalesce((item ->> 'quantity')::int, 0);
    if v_qty < 1 then
      continue;
    end if;
    update public.products
       set total_sold = greatest(0, total_sold - v_qty * p_stock_sign)
     where id = v_pid;
  end loop;
end;
$$;

-- Re-point the three stock-adjustment sites at the sold counter as well, each
-- with the sign that already governs its stock move.

create or replace function public.orders_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.adjust_order_stock(new.items, -1);
  perform public.adjust_order_sold(new.items, -1);
  return null;
end;
$$;

create or replace function public.orders_after_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    perform public.adjust_order_stock(new.items, 1);
    perform public.adjust_order_sold(new.items, 1);
  elsif new.status <> 'cancelled' and old.status = 'cancelled' then
    perform public.adjust_order_stock(new.items, -1);
    perform public.adjust_order_sold(new.items, -1);
  end if;
  return null;
end;
$$;

create or replace function public.return_requests_after_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_items jsonb;
begin
  if new.status = 'approved' and old.status <> 'approved' then
    select items into v_items from public.orders where id = new.order_id;
    perform public.adjust_order_stock(v_items, 1);
    perform public.adjust_order_sold(v_items, 1);
  end if;
  return null;
end;
$$;

-- Backfill from existing order history to match the forward trigger semantics:
-- non-cancelled orders count their units; approved returns on those orders
-- subtract them back out.
with sold as (
  select (it ->> 'productId')::uuid as product_id,
         sum(coalesce((it ->> 'quantity')::int, 0)) as qty
    from public.orders o
    cross join lateral jsonb_array_elements(o.items) it
   where o.status <> 'cancelled'
     and (it ->> 'productId') is not null
   group by 1
),
returned as (
  select (it ->> 'productId')::uuid as product_id,
         sum(coalesce((it ->> 'quantity')::int, 0)) as qty
    from public.return_requests r
    join public.orders o on o.id = r.order_id
    cross join lateral jsonb_array_elements(o.items) it
   where r.status = 'approved'
     and o.status <> 'cancelled'
     and (it ->> 'productId') is not null
   group by 1
)
update public.products p
   set total_sold = greatest(0, coalesce(s.qty, 0) - coalesce(rt.qty, 0))
  from sold s
  left join returned rt on rt.product_id = s.product_id
 where p.id = s.product_id;
