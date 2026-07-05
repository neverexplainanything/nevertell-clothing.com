# Architecture

One Next.js app on Vercel, talking directly to a managed Supabase project. There is no
custom API tier — the browser and Server Components speak to Postgres through the
Supabase client, and **Row Level Security is the boundary**.

```
                     ┌──────────────────────────────────┐
                     │  https://nevertell-clothing.com    │
                     └─────────────────┬──────────────────┘
                                       │  Vercel edge + CDN
                     ┌─────────────────┴──────────────────┐
                     │            Next.js 16 app           │
                     │  RSC · Client Components · proxy.ts │
                     └─────────────────┬──────────────────┘
                                       │  supabase-js (anon / authed)
                     ┌─────────────────┴──────────────────┐
                     │              Supabase               │
                     │  Postgres (RLS · triggers · RPCs)   │
                     │  Auth · Storage · Edge Functions    │
                     └─────────────────────────────────────┘
```

There's a fuller mermaid version (with the auth-email and order-creation sub-flows) in
the top-level [`README.md`](../README.md).

## Services

- **Frontend** — Next.js 16 App Router (React 19, Tailwind v4), built with Bun, hosted on
  Vercel. Server Components fetch public data at render time; client components (cart,
  wishlist, presave, auth, notifications, chatbot) keep local state in React Context
  providers mounted in `src/app/layout.tsx`.
- **Backend** — a Supabase project: Postgres for all data, Auth for email/password
  sessions, Storage for product images and media, and one Edge Function (`send-email`).
  There is **no separate application server** — the schema, its access rules, and the
  server-side business logic all live inside Postgres.

Because there is no stateful app server, Vercel can scale the frontend freely; all
per-request trust decisions are made by Postgres RLS and triggers.

## The client layer (`src/lib/supabase/`)

Three Supabase clients, picked by execution context. **None of them ever carries the
service-role key** — that key is server-only (seed script + Edge Functions).

| Client           | File        | Runs as        | Use                                                                                                |
| ---------------- | ----------- | -------------- | -------------------------------------------------------------------------------------------------- |
| Anon (stateless) | `anon.ts`   | `anon`         | Public reads (products, categories, hero, settings) in RSC + at build time. Never touches cookies. |
| Server (cookies) | `server.ts` | signed-in user | Authed Server Components / route handlers.                                                         |
| Browser          | `client.ts` | signed-in user | Authed client-side calls, incl. the whole admin data layer.                                        |

`src/proxy.ts` (the Next 16 "proxy", formerly middleware) runs on every matched request
to refresh the Supabase session cookie — and now also enforces the site-access gate
(see [backend.md](backend.md#site-access-lock)).

## Request flow

1. A browser request for a page hits Vercel and lands on a Server Component.
2. The component imports from `src/lib/api.ts`, which uses the **anon** client to read
   public data (products, hero, settings) directly from Postgres.
3. Every reader in `api.ts` wraps its call in try/catch and returns `[]` / `null` / a
   default on failure, so a page renders even when Supabase is unreachable — you can
   iterate on UI without the backend fully up.
4. Client components talk to Postgres directly from the browser via the memoised browser
   client. Auth (sign in/up/reset) goes through Supabase Auth, exposed via
   `src/lib/auth-context.tsx`.
5. The admin panel (`src/app/admin/*`) uses `src/lib/admin-api.ts`, which runs **as the
   signed-in admin user** — RLS grants `is_admin()` full access to the admin-managed
   tables. No elevated key reaches the browser.

## What state lives where

| State                        | Location                                  | Notes                                                         |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| Product catalogue            | Postgres `products`                       | Seeded via `make seed` (`scripts/seed.ts`, service-role key). |
| Orders, customers, addresses | Postgres                                  | See [backend.md](backend.md#main-tables).                     |
| Cart                         | Browser (React Context) + `profiles` cart | Persisted to the user's profile on sign-in.                   |
| Wishlist                     | Postgres `wishlist_items` (signed-in)     | localStorage fallback for guests.                             |
| Auth session                 | Supabase cookie/JWT                       | Rotated in `proxy.ts`; read via `auth-context`.               |
| Site-access gate token       | `nt_site_access` cookie                   | Validated by the `site_gate` RPC in `proxy.ts`.               |
| Locale (en / nl)             | Cookie                                    | `src/lib/i18n/`.                                              |
| Static seed data             | Git (`scripts/seed.ts`)                   | Source of truth for the seed script only.                     |

## Cross-cutting conventions

- **Never trust the browser for money or moderation.** Order totals, discounts, review
  authorship/status, and stock are re-derived server-side by Postgres triggers. The
  client can replay the Data API with arbitrary payloads — keep trust-sensitive logic in
  triggers/RPCs, not in `api.ts`. (See the invariants in [`AGENTS.md`](../AGENTS.md).)
- **Reads degrade, writes surface.** `api.ts` readers swallow errors and return empty;
  write helpers throw or return `{ ok: false, reason }` so the UI can show the failure.
- **`snake_case` stays in Postgres.** The `toX()` / `rowToX()` mappers convert at the data
  layer; components only ever see `camelCase` domain types.
