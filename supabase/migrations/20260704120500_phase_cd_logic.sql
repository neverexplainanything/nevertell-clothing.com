-- Phase C/D server logic: the PocketBase Go hooks reimplemented as Postgres
-- triggers. These run regardless of who calls the API, so the anti-tamper and
-- moderation rules can't be bypassed by talking to the REST endpoint directly.

-- ─── inventory helper ────────────────────────────────────────────────────────
-- Applies a signed quantity delta to each size-tracked line of an order's items.
-- sign -1 = sell (order placed), +1 = restock (cancel / return). Untracked
-- products/sizes are left alone; no count drops below zero.
create or replace function public.adjust_order_stock(p_items jsonb, p_sign int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item   jsonb;
  v_pid  uuid;
  v_size text;
  v_qty  int;
  v_stock jsonb;
  v_next int;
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
    v_size := coalesce(item ->> 'size', '');
    v_qty := coalesce((item ->> 'quantity')::int, 0);
    if v_size = '' or v_qty < 1 then
      continue;
    end if;
    select stock_by_size into v_stock from public.products where id = v_pid;
    if v_stock is null or not (v_stock ? v_size) then
      continue;
    end if;
    v_next := (v_stock ->> v_size)::int + v_qty * p_sign;
    if v_next < 0 then
      v_next := 0;
    end if;
    update public.products
       set stock_by_size = jsonb_set(stock_by_size, array[v_size], to_jsonb(v_next))
     where id = v_pid;
  end loop;
end;
$$;

-- ─── order create guard (orders.go) ──────────────────────────────────────────
-- Reprices every line from the trusted catalogue, recomputes the subtotal,
-- re-validates the discount code (active, unexpired, min-subtotal, once-per-
-- customer), guards against overselling, and forces status = pending. Prices
-- and totals from the browser are never trusted.
create or replace function public.orders_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  item      jsonb;
  new_items jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_pid     uuid;
  v_qty     int;
  v_size    text;
  v_price   numeric;
  v_name    text;
  v_stock   jsonb;
  v_disc    public.discount_codes%rowtype;
  v_used    int;
begin
  new.status := 'pending';
  new.email := lower(trim(new.email));

  if new.items is null or jsonb_typeof(new.items) <> 'array'
     or jsonb_array_length(new.items) = 0 then
    raise exception 'Order has no items';
  end if;

  for item in select * from jsonb_array_elements(new.items) loop
    v_pid := (item ->> 'productId')::uuid;
    v_qty := coalesce((item ->> 'quantity')::int, 0);
    v_size := coalesce(item ->> 'size', '');
    if v_qty < 1 then
      raise exception 'Invalid quantity in order';
    end if;

    select price, name, stock_by_size into v_price, v_name, v_stock
      from public.products where id = v_pid;
    if not found then
      raise exception 'Order references an unknown product';
    end if;

    -- Oversell guard for size-tracked products.
    if v_stock is not null and v_stock ? v_size then
      if (v_stock ->> v_size)::int < v_qty then
        raise exception 'Insufficient stock for "%"', v_name;
      end if;
    end if;

    v_subtotal := v_subtotal + v_price * v_qty;
    new_items := new_items || jsonb_build_object(
      'productId', item ->> 'productId',
      'productSlug', item ->> 'productSlug',
      'productName', coalesce(item ->> 'productName', v_name),
      'productImage', item ->> 'productImage',
      'size', v_size,
      'quantity', v_qty,
      'price', v_price
    );
  end loop;

  new.items := new_items;
  new.subtotal := v_subtotal;

  -- Re-validate + reprice the discount from the trusted subtotal.
  new.discount_amount := 0;
  if coalesce(new.discount_code, '') <> '' then
    select * into v_disc from public.discount_codes
      where code = upper(trim(new.discount_code)) and active = true
      limit 1;
    if found
       and (v_disc.expires_at is null or v_disc.expires_at > now())
       and v_subtotal >= coalesce(v_disc.min_subtotal, 0) then
      if v_disc.once_per_customer then
        select count(*) into v_used from public.orders
          where discount_code = v_disc.code
            and (email = new.email
                 or (new.user_id is not null and user_id = new.user_id));
        if v_used > 0 then
          new.discount_code := '';
        end if;
      end if;
      if coalesce(new.discount_code, '') <> '' then
        new.discount_code := v_disc.code;
        new.discount_amount := round(v_subtotal * v_disc.discount_percent / 100, 2);
      end if;
    else
      new.discount_code := '';
    end if;
  end if;

  return new;
end;
$$;

create trigger orders_before_insert
  before insert on public.orders
  for each row execute function public.orders_before_insert();

-- Draw purchased items down from inventory once the order is committed.
create or replace function public.orders_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.adjust_order_stock(new.items, -1);
  return null;
end;
$$;

create trigger orders_after_insert
  after insert on public.orders
  for each row execute function public.orders_after_insert();

-- Cancelling returns stock; un-cancelling takes it back out.
create or replace function public.orders_after_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    perform public.adjust_order_stock(new.items, 1);
  elsif new.status <> 'cancelled' and old.status = 'cancelled' then
    perform public.adjust_order_stock(new.items, -1);
  end if;
  return null;
end;
$$;

create trigger orders_after_update
  after update on public.orders
  for each row execute function public.orders_after_update();

-- ─── review create guard (reviews.go) ────────────────────────────────────────
-- A customer may only review a product they've actually bought. Authorship and
-- status are pinned server-side so a forged user / authorName / status can't be
-- stored.
create or replace function public.reviews_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name   text;
  v_bought boolean;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to write a review';
  end if;

  new.user_id := auth.uid();
  select coalesce(nullif(name, ''), email) into v_name
    from public.profiles where id = auth.uid();
  new.author_name := coalesce(v_name, 'Anonymous');
  new.status := 'pending';

  select exists (
    select 1 from public.orders o
    where o.user_id = auth.uid()
      and o.status <> 'cancelled'
      and exists (
        select 1 from jsonb_array_elements(o.items) it
        where it ->> 'productId' = new.product_id::text
      )
  ) into v_bought;

  if not v_bought then
    raise exception 'You can only review products you have purchased';
  end if;

  return new;
end;
$$;

create trigger reviews_before_insert
  before insert on public.reviews
  for each row execute function public.reviews_before_insert();

-- ─── return approval restock (returns.go) ────────────────────────────────────
-- Approving a return adds its order's line-item quantities back into stock.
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
  end if;
  return null;
end;
$$;

create trigger return_requests_after_update
  after update on public.return_requests
  for each row execute function public.return_requests_after_update();

-- ─── audit attribution (admin.go) ────────────────────────────────────────────
-- Stamp the acting admin onto every audit row so the client can't forge it.
create or replace function public.audit_log_fill()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  select email into new.user_email from public.profiles where id = auth.uid();
  new.user_email := coalesce(new.user_email, '');
  return new;
end;
$$;

create trigger audit_log_fill
  before insert on public.audit_log
  for each row execute function public.audit_log_fill();
