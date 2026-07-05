<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

Known renames that already apply here:

- `middleware.ts` is gone — it's **`proxy.ts`** at the project root (`src/proxy.ts`), exporting a `proxy` function, not `middleware`. Don't recreate `middleware.ts`; it won't run. Ours refreshes the Supabase session — don't add logic between creating the client and `getUser()`.
- Page `params` / `searchParams` are **`Promise`s** — `await` them. Use the `PageProps<'/route'>` global helper for page prop types; `generateStaticParams` returns `Promise<Array<{ slug: string }>>`.

This file is project-specific guidance for coding agents. For product features and deploy setup, see [`README.md`](./README.md).

## Stack

Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + Tailwind v4 + shadcn/ui on **`@base-ui/react`**, Supabase (Postgres + Auth + Storage + Edge Functions), Bun, Vercel. No test runner — verification is type-check + lint + build + manual checks.

## Commands

Run before considering any change done:

```bash
make check      # format-check + type-check + lint
```

Individually: `make format`, `make type-check` (`bunx tsc --noEmit`), `make lint`. `make dev` for a local server; `make db-start` / `make seed` for the local Supabase stack (needs Docker). Package manager is **Bun** — use `bun` / `bunx`, never `npm` / `npx` / `yarn`. There is no `make test`.

## UI: `@base-ui/react`, not Radix

shadcn/ui here is wired to `@base-ui/react`. **There is no `asChild` prop.** Use the **`render` prop** instead:

```tsx
// WRONG — nested <button><button> hydration error
<SheetTrigger asChild><Button>Open</Button></SheetTrigger>
// CORRECT
<SheetTrigger render={<Button />}>Open</SheetTrigger>
```

Applies to every primitive (`Dialog.Trigger`, `Dialog.Close`, `Button`, …). For a link that closes a dialog/sheet, use `SheetClose render={<Link href="…" />}`.

## Architecture

- **Data fetching is client/RSC-direct, not Server Actions.** The storefront talks to Supabase through `src/lib/api.ts` and the admin panel through `src/lib/admin-api.ts`. There are no `app/api/*` routes except `src/app/auth/confirm/route.ts` (email-link OTP verification).
- `src/lib/supabase/anon.ts` — stateless **anon** client for public reads (products, categories, hero, settings). Safe in Server Components and at build time (`generateStaticParams`). Never carries a session.
- `src/lib/supabase/server.ts` — cookie-aware server client for authed Server Components / route handlers.
- `src/lib/supabase/client.ts` — memoised **browser** client for authed client-side calls.
- `src/lib/admin-api.ts` — the admin panel's data layer. It runs **as the signed-in admin user** (browser client); RLS grants `is_admin()` full access. **No service-role key ever reaches the browser.** Mutations write an `audit_log` row (the acting admin is stamped by a trigger, not the client).
- `supabase/migrations/*.sql` — timestamp-prefixed, applied in order. **Never edit a migration that's already been applied** (check live state first) — add a new `<timestamp>_description.sql` and `bunx supabase db push` / `bunx supabase migration up`.
- `supabase/functions/send-email` — the only place email is sent (Resend); no-ops without `RESEND_API_KEY`.

Server-side business logic lives in Postgres **triggers** (they reimplement the original PocketBase Go hooks): order reprice/discount/stock (`orders_before_insert` / `_after_insert` / `_after_update`), review purchase-gate (`reviews_before_insert`), return restock (`return_requests_after_update`), audit stamping (`audit_log_fill`), and product-event notification fan-out (`products_after_*_notify`).

## Security invariants (read before touching RLS, auth, orders, or admin)

The RLS model here mirrors standard Supabase: `anon` / `authenticated` hold **broad table grants** (see `..._grants.sql`), so a table is only as safe as its policies — RLS is the boundary, not the app code.

1. **Every new table needs RLS + explicit per-operation policies.** Enable RLS and add `SELECT` / `INSERT` / `UPDATE` / `DELETE` policies, each with `USING` and (for insert/update) `WITH CHECK`. A table with RLS on but no policy is closed; a table with a loose policy is wide open to anyone with the public anon key calling the Data API directly.
2. **Privileged columns can't be protected by RLS alone** (RLS is row-level, not column-level). `profiles.is_admin` / `early_access_approved` are writable under the `profiles_update_self` policy, so a `BEFORE UPDATE` trigger (`guard_profile_privilege_columns`) blocks a non-admin from changing them. Don't drop that guard or add a broad profiles update path that bypasses it.
3. **A blocked `.update()` / `.insert()` returns zero rows, not an error.** Code that only checks `{ error }` silently no-ops when RLS denies the write. If the row count matters, `.select()` the result and verify it's non-empty.
4. **Never trust the browser for money or moderation.** Order totals, discount amounts, review authorship/status, and stock are all re-derived server-side by triggers — the client can replay the Data API with arbitrary payloads. Keep new trust-sensitive logic in triggers/RPCs, not in `api.ts`.
5. **Guest checkout goes through the `create_order` RPC, not a direct insert.** Guests deliberately can't `SELECT` orders, so `INSERT … RETURNING` (`.insert().select()`) fails for them. `createOrder` calls the `SECURITY DEFINER create_order(payload)` RPC, which sets `user_id = auth.uid()` server-side. Don't switch it back to a direct insert.
6. **The service-role key is server-only** — seed script + Edge Functions. It bypasses RLS; never import it into client code or an `NEXT_PUBLIC_` var.

## Conventions

- **Prettier**: no semicolons, single quotes, 100-char width, `trailingComma: es5`. `make format` before committing — don't hand-format. No `prettier-plugin-tailwindcss` (avoids churning class order across the copied UI).
- Path alias `@/*` → `src/*`.
- **DB ↔ domain**: Postgres is `snake_case`; convert at the data-layer boundary with the `toX()` / `rowToX()` mappers. Don't leak `snake_case` into components.
- **Read helpers degrade gracefully** — wrap in try/catch and return `[]` / `null` / a default so pages render with the backend down. **Write helpers** throw or return a result object (`{ ok: false, reason }`) so the UI can surface errors.
- Semantic Tailwind tokens (`bg-background`, `text-muted-foreground`, …) — they switch light/dark automatically; avoid hard-coded `bg-white` / `text-black` unless the surface is intentionally fixed.
- Env vars are documented in `.env.local.example`; don't add a required one without updating that file **and** `README.md`'s Vercel env table.
