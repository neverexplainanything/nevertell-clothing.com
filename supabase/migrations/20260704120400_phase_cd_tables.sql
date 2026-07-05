-- Phase C/D tables: reviews, returns, stock reminders, notifications, wishlist,
-- presaves, contact messages, integrations, audit log, media, refunds — plus
-- the columns the admin panel and Phase D features need.

-- ─── profiles: verified mirror + admin update policy ─────────────────────────
-- The admin customers list needs each user's verified state, which lives on
-- auth.users. Mirror it onto profiles (kept in sync by a trigger) so it's
-- readable through the normal API.
alter table public.profiles add column if not exists verified boolean not null default false;

create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
     set verified = (new.email_confirmed_at is not null),
         email = new.email
   where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update on auth.users
  for each row execute function public.sync_profile_from_auth();

-- Admins can view/manage any profile (grant admin, approve early access). The
-- privilege-column guard already permits is_admin() to change is_admin /
-- early_access_approved.
create policy profiles_update_admin
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- ─── new catalogue/admin columns ─────────────────────────────────────────────
alter table public.categories add column if not exists description text not null default '';
alter table public.orders add column if not exists tracking text not null default '';

-- ─── reviews ─────────────────────────────────────────────────────────────────
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid        not null references public.products (id) on delete cascade,
  user_id     uuid        not null references auth.users (id) on delete cascade,
  author_name text        not null default '',
  rating      integer     not null check (rating between 1 and 5),
  title       text        not null default '',
  comment     text        not null default '',
  status      text        not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, product_id)
);
create index reviews_product_idx on public.reviews (product_id, status);
create trigger reviews_set_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();
alter table public.reviews enable row level security;

-- Public sees approved reviews; a user sees their own (any status); admins see all.
create policy reviews_select on public.reviews for select
  using (status = 'approved' or auth.uid() = user_id or public.is_admin());
-- Insert is gated by the reviews_guard trigger (purchase check + pin fields).
create policy reviews_insert on public.reviews for insert
  with check (auth.uid() is not null);
create policy reviews_update_admin on public.reviews for update
  using (public.is_admin()) with check (public.is_admin());
create policy reviews_delete_admin on public.reviews for delete
  using (public.is_admin());

-- ─── return requests ─────────────────────────────────────────────────────────
create table public.return_requests (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid        not null references public.orders (id) on delete cascade,
  user_id     uuid        references auth.users (id) on delete set null,
  reason      text        not null default '',
  status      text        not null default 'requested' check (status in ('requested', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index return_requests_order_idx on public.return_requests (order_id);
create trigger return_requests_set_updated_at before update on public.return_requests
  for each row execute function public.set_updated_at();
alter table public.return_requests enable row level security;

create policy return_requests_select on public.return_requests for select
  using (auth.uid() = user_id or public.is_admin());
create policy return_requests_insert on public.return_requests for insert
  with check (auth.uid() is not null and auth.uid() = user_id);
create policy return_requests_update_admin on public.return_requests for update
  using (public.is_admin()) with check (public.is_admin());
create policy return_requests_delete_admin on public.return_requests for delete
  using (public.is_admin());

-- ─── stock reminders (back-in-stock) ─────────────────────────────────────────
create table public.stock_reminders (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid        not null references public.products (id) on delete cascade,
  size        text        not null default '',
  email       text        not null,
  notified    boolean     not null default false,
  created_at  timestamptz not null default now(),
  unique (product_id, size, email)
);
alter table public.stock_reminders enable row level security;

-- Anyone (incl. guests) can subscribe. A signed-in user can see/cancel their own
-- (matched on their JWT email); admins manage all.
create policy stock_reminders_insert on public.stock_reminders for insert
  with check (true);
create policy stock_reminders_select on public.stock_reminders for select
  using (public.is_admin() or email = (auth.jwt() ->> 'email'));
create policy stock_reminders_update_admin on public.stock_reminders for update
  using (public.is_admin()) with check (public.is_admin());
create policy stock_reminders_delete on public.stock_reminders for delete
  using (public.is_admin() or email = (auth.jwt() ->> 'email'));

-- ─── notifications (in-app inbox) ────────────────────────────────────────────
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  type        text        not null default 'announcement',
  title       text        not null default '',
  body        text        not null default '',
  product_id  uuid        references public.products (id) on delete set null,
  read        boolean     not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;

create policy notifications_select_owner on public.notifications for select
  using (auth.uid() = user_id);
create policy notifications_update_owner on public.notifications for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy notifications_delete_owner on public.notifications for delete
  using (auth.uid() = user_id);
-- Admins fan out broadcasts to any user.
create policy notifications_insert_admin on public.notifications for insert
  with check (public.is_admin());

-- ─── wishlist items ──────────────────────────────────────────────────────────
create table public.wishlist_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  product_id  uuid        not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);
alter table public.wishlist_items enable row level security;
create policy wishlist_owner_all on public.wishlist_items for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- ─── presaves ────────────────────────────────────────────────────────────────
create table public.presaves (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  product_id  uuid        not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);
alter table public.presaves enable row level security;
create policy presaves_owner_all on public.presaves for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- ─── contact messages ────────────────────────────────────────────────────────
create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null,
  email       text        not null,
  subject     text        not null,
  message     text        not null,
  handled     boolean     not null default false,
  created_at  timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create policy contact_messages_insert on public.contact_messages for insert
  with check (true);
create policy contact_messages_admin on public.contact_messages for all
  using (public.is_admin()) with check (public.is_admin());

-- ─── integrations ────────────────────────────────────────────────────────────
create table public.integrations (
  id          uuid primary key default gen_random_uuid(),
  key         text        not null unique,
  name        text        not null,
  category    text        not null default '',
  description text        not null default '',
  enabled     boolean     not null default true,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger integrations_set_updated_at before update on public.integrations
  for each row execute function public.set_updated_at();
alter table public.integrations enable row level security;
create policy integrations_select_public on public.integrations for select using (true);
create policy integrations_update_admin on public.integrations for update
  using (public.is_admin()) with check (public.is_admin());

insert into public.integrations (key, name, category, description, enabled, sort_order) values
  ('payment.card', 'Card', 'payment', 'Credit / debit card payments', true, 0),
  ('payment.ideal', 'iDEAL', 'payment', 'iDEAL bank transfer', true, 1),
  ('payment.klarna', 'Klarna', 'payment', 'Buy now, pay later', true, 2),
  ('payment.revolut_pay', 'Revolut Pay', 'payment', 'Pay with Revolut', true, 3)
on conflict (key) do nothing;

-- ─── audit log ───────────────────────────────────────────────────────────────
create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  action      text        not null,
  target      text        not null default '',
  record_id   text        not null default '',
  summary     text        not null default '',
  user_id     uuid,
  user_email  text        not null default '',
  created_at  timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
-- Admins write (the trigger stamps who) and read.
create policy audit_log_insert_admin on public.audit_log for insert
  with check (public.is_admin());
create policy audit_log_select_admin on public.audit_log for select
  using (public.is_admin());

-- ─── media (Storage-backed uploads) ──────────────────────────────────────────
create table public.media (
  id          uuid primary key default gen_random_uuid(),
  path        text        not null,
  url         text        not null default '',
  alt         text        not null default '',
  created_at  timestamptz not null default now()
);
alter table public.media enable row level security;
create policy media_select_public on public.media for select using (true);
create policy media_admin on public.media for all
  using (public.is_admin()) with check (public.is_admin());

-- ─── refunds ─────────────────────────────────────────────────────────────────
create table public.refunds (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid        not null references public.orders (id) on delete cascade,
  amount      numeric     not null default 0,
  reason      text        not null default '',
  status      text        not null default 'pending' check (status in ('pending', 'completed', 'rejected')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger refunds_set_updated_at before update on public.refunds
  for each row execute function public.set_updated_at();
alter table public.refunds enable row level security;
create policy refunds_admin on public.refunds for all
  using (public.is_admin()) with check (public.is_admin());
