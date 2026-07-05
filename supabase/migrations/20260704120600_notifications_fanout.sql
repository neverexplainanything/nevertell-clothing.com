-- Notification fan-out (notifications.go): product lifecycle events generate
-- in-app notifications. All best-effort UX — implemented as triggers so they
-- fire however the product row is written (admin panel, seed, SQL).
--
--   new product (not coming-soon)        → notify every user
--   total stock 0 → positive             → notify users who wishlisted it
--   on_sale false → true                 → notify users who wishlisted it
--   status coming-soon → preorder/avail  → notify users who pre-saved it

create or replace function public.total_stock(p jsonb)
returns int
language sql
immutable
as $$
  select coalesce(sum(v::int), 0)::int
    from jsonb_each_text(coalesce(p, '{}'::jsonb)) as e(k, v);
$$;

-- New product → announce to everyone (unless it's still coming-soon; a
-- "now available" ping fires later when it releases).
create or replace function public.products_after_insert_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from 'coming-soon' then
    insert into public.notifications (user_id, type, title, body, product_id)
    select p.id, 'new_product', 'New arrival', new.name, new.id
      from public.profiles p;
  end if;
  return null;
end;
$$;

create trigger products_after_insert_notify
  after insert on public.products
  for each row execute function public.products_after_insert_notify();

-- Product updates: restock, sale start, and release transitions.
create or replace function public.products_after_update_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Restock: total stock moved from 0 to positive. Requires the old side to
  -- have tracked stock, so first-time stock init doesn't spam.
  if old.stock_by_size is not null
     and public.total_stock(old.stock_by_size) = 0
     and public.total_stock(new.stock_by_size) > 0 then
    insert into public.notifications (user_id, type, title, body, product_id)
    select w.user_id, 'restock', 'Back in stock', new.name, new.id
      from public.wishlist_items w
     where w.product_id = new.id;
  end if;

  -- Sale start: on_sale flipped false → true.
  if new.on_sale and not old.on_sale then
    insert into public.notifications (user_id, type, title, body, product_id)
    select w.user_id, 'wishlist_sale', 'Now on sale', new.name, new.id
      from public.wishlist_items w
     where w.product_id = new.id;
  end if;

  -- Release: moved out of coming-soon into preorder/available.
  if old.status = 'coming-soon' and new.status in ('preorder', 'available') then
    insert into public.notifications (user_id, type, title, body, product_id)
    select pr.user_id, 'now_available', 'Now available', new.name, new.id
      from public.presaves pr
     where pr.product_id = new.id;
  end if;

  return null;
end;
$$;

create trigger products_after_update_notify
  after update on public.products
  for each row execute function public.products_after_update_notify();
