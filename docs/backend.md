# Backend

The backend is a **Supabase** project — there's no custom server. Everything lives under
`supabase/`:

```
supabase/
├── config.toml       # local stack config (ports, auth, email)
├── migrations/       # timestamp-prefixed SQL, applied in order
├── functions/        # Edge Functions (Deno) — currently just send-email
├── templates/        # auth email templates
└── snippets/         # saved SQL snippets
```

Local stack (needs Docker):

```sh
make db-start   # bunx supabase start — Postgres + Auth + Storage + Studio + Mailpit
make seed       # populate catalogue (scripts/seed.ts, service-role key)
make db-reset   # wipe + re-apply every migration from scratch
make db-stop
```

`db-start` prints the API URL, anon key, and service-role key. Studio is at
`http://localhost:54323`; captured emails at Mailpit `http://localhost:54324`.

## Migrations

Plain SQL files in `supabase/migrations/`, named `<timestamp>_<description>.sql` and
applied in filename order. Add a change by creating a **new** file (never edit one that's
already been applied — check the live schema first), then:

```sh
bunx supabase migration up   # apply locally
make db-push                 # bunx supabase db push — apply to the linked project
```

> **Timestamp collisions.** The prefix is the ordering key _and_ the primary key in
> `supabase_migrations.schema_migrations`. Two files sharing a prefix will fail to apply
> with a `LegacyMigrationApplyError`. Bump to a later timestamp if you hit one.

Current migrations, in order:

| File                         | Adds                                                             |
| ---------------------------- | ---------------------------------------------------------------- |
| `…_foundation.sql`           | `pgcrypto`, `profiles`, `is_admin()`, auth-user sync triggers.   |
| `…_catalogue.sql`            | `products`, `categories`, `media`.                               |
| `…_commerce.sql`             | `orders`, `addresses`, `discount_codes`, `store_settings`, hero. |
| `…_grants.sql`               | Broad table/routine grants to `anon` / `authenticated`.          |
| `…_phase_cd_tables.sql`      | `reviews`, `returns`, `wishlist`, `presaves`, `audit_log`, …     |
| `…_phase_cd_logic.sql`       | The triggers/RPCs for the above.                                 |
| `…_notifications_fanout.sql` | Product-event → `notifications` fan-out.                         |
| `…_create_order_rpc.sql`     | The `create_order` SECURITY DEFINER RPC (guest checkout).        |
| `…_site_lock.sql`            | Site-access lock table + gate/unlock/admin RPCs.                 |
| `…_site_lock_content.sql`    | Customisable teaser copy on the lock screen.                     |

## Security model — RLS is the boundary

The `grants.sql` migration gives `anon` and `authenticated` **broad table grants**
(standard Supabase), so a table is only as safe as its policies. RLS — not app code — is
the security boundary. The rules (spelled out in [`AGENTS.md`](../AGENTS.md)):

1. **Every new table needs RLS enabled + explicit per-operation policies** (`SELECT` /
   `INSERT` / `UPDATE` / `DELETE`, each with `USING` and, for writes, `WITH CHECK`). RLS
   on with no policy = closed; a loose policy = wide open to anyone with the public anon
   key hitting the Data API directly.
2. **RLS is row-level, not column-level.** Privileged columns (`profiles.is_admin`,
   `early_access_approved`) are guarded by the `profiles_guard_privileges` BEFORE UPDATE
   trigger — don't drop it or add a broad profiles-update path that bypasses it.
3. **A denied write returns zero rows, not an error.** If the row count matters,
   `.select()` and verify.
4. **Guest checkout goes through `create_order`**, not a direct insert (guests can't
   `SELECT` orders, so `insert().select()` would fail). The RPC sets
   `user_id = auth.uid()` server-side.
5. **The service-role key is server-only** (seed script + Edge Functions). It bypasses
   RLS — never import it into client code or an `NEXT_PUBLIC_` var.

## Business logic lives in Postgres

Anything the client must not be able to bypass is a **trigger** or a **SECURITY DEFINER
RPC**, not app code:

| Where                                                      | Does                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `orders_before_insert` / `_after_insert` / `_after_update` | Reprice lines, recompute totals, re-validate the discount, guard stock, then decrement `stock_by_size`. |
| `reviews_before_insert`                                    | Purchase-gate — only buyers of the product can review it.                                               |
| `return_requests_after_update`                             | Restock on an approved return.                                                                          |
| `products_after_insert_notify` / `_after_update_notify`    | Fan out new-product / restock notifications.                                                            |
| `audit_log_fill`                                           | Stamp the acting admin on every audit row (not client-set).                                             |
| `guard_profile_privilege_columns`                          | Block non-admins from escalating `is_admin`.                                                            |
| `create_order(payload)` RPC                                | Guest-safe order insert (see rule 4).                                                                   |

## Admin

There's one admin concept: a boolean **`profiles.is_admin`** column, checked by the
SECURITY DEFINER `is_admin()` function that every admin RLS policy references. The
`/admin` panel gates its UI on it and its data layer (`admin-api.ts`) runs as the
signed-in admin user — RLS grants that user full access to the admin-managed tables. No
service-role key is ever involved. Mutations write an `audit_log` row.

Create/promote a local admin with `make create-admin` (uses the service-role key to make
a pre-confirmed `is_admin` user — local dev only).

## Site-access lock

A password gate that puts the whole storefront behind a shared password (a soft
pre-launch / private-store gate — admins and the auth flows are always exempt). Config
lives in a `site_lock` table with **RLS on and no policies**, so the bcrypt password hash
is unreachable via the Data API; all access goes through SECURITY DEFINER RPCs:

- `unlock_site(password)` — returns the current unlock token iff the password matches.
- `site_gate(token)` — the boolean `proxy.ts` checks per request (open when disabled,
  always open for admins, else requires a matching token).
- `admin_get_site_lock()` / `admin_set_site_lock(enabled, password, heading, message)` —
  admin-gated config; a new password rotates the token, revoking outstanding cookies.
- `get_site_lock_content()` — the public teaser copy for the `/locked` screen.

The gate is toggled from **Admin → Settings → Site access**. Enforcement is in
`src/proxy.ts` and fails open on error (a transient DB hiccup won't lock everyone out).

## Edge Functions

`supabase/functions/send-email` (Deno) is the **only** place email is sent, via Resend.
It no-ops without `RESEND_API_KEY`. Deploy and configure it with:

```sh
bunx supabase functions deploy send-email
bunx supabase secrets set RESEND_API_KEY=… EMAIL_FROM=…
```

## Main tables

`profiles`, `products`, `categories`, `media`, `orders`, `addresses`, `refunds`,
`discount_codes`, `store_settings`, `hero_content`, `integrations`, `reviews`,
`return_requests`, `wishlist_items`, `presaves`, `stock_reminders`, `notifications`,
`contact_messages`, `audit_log`, `site_lock`.

For the exact columns on any table, read the migration that created it.
