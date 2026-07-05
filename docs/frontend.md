# Frontend

Next.js 16 App Router, React 19, Tailwind v4. Bun is the package manager and runtime.

## Directory layout

```
src/
├── app/         # App Router routes (one folder per segment) + /admin/* + /auth/confirm
├── components/  # shared components
│   └── ui/      # shadcn primitives wired to @base-ui/react
├── lib/         # data layer, React contexts, i18n, utilities
│   └── supabase/# anon / server / client / env
└── proxy.ts     # Supabase session refresh + site-access gate (Next 16 "proxy")
```

Routes worth knowing:

- `app/page.tsx` — home (hero + featured products)
- `app/products/` — listing + `[slug]/` detail (`generateStaticParams`)
- `app/admin/` — admin panel (gated on `profiles.is_admin`; see [backend.md](backend.md))
- `app/checkout/`, `app/orders/`, `app/profile/`, `app/wishlist/`, `app/restock-alerts/`
  — customer flows
- `app/auth/confirm/route.ts` — the **only** app route handler (email-link OTP verify)
- `app/locked/` — the site-access gate screen

## Next.js 16 essentials

This is Next.js **16**, not 13/14/15. The breaking changes that catch people out:

- Page `params` and `searchParams` are `Promise<{...}>` — always `await` them.
- Use the global `PageProps<'/route'>` helper for page prop types instead of hand-rolling
  a params type. `generateStaticParams` returns `Promise<Array<{ slug: string }>>`.
- Middleware is renamed: it's **`src/proxy.ts`**, exporting a `proxy` function (not
  `middleware`). Don't recreate `middleware.ts` — it won't run.
- Turbopack is the default dev bundler.

When in doubt, the authoritative reference ships in `node_modules/next/dist/docs/` — it
matches the installed version.

## UI primitives — `@base-ui/react`, not Radix

shadcn/ui here is layered on `@base-ui/react`. Radix is **not installed**, and there is
**no `asChild` prop**. Use the `render` prop instead:

```tsx
// WRONG — nested <button><button> hydration error
<SheetTrigger asChild>
  <Button>Open</Button>
</SheetTrigger>

// CORRECT
<SheetTrigger render={<Button />}>Open</SheetTrigger>
```

This applies to every primitive (`Dialog.Trigger`, `Dialog.Close`, `Button`, …). For a
link that closes a dialog/sheet, use `SheetClose render={<Link href="…" />}`.

## Data fetching — client/RSC-direct, not Server Actions

There is **no `app/api/*` tier** (except the `/auth/confirm` OTP route). The storefront
reads through `src/lib/api.ts` and the admin panel writes through `src/lib/admin-api.ts`,
both hitting Supabase directly.

Every reader in `api.ts` follows the same shape:

```ts
export async function getProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabaseAnon.from('products').select('*')
    if (error) throw error
    return (data ?? []).map(toProduct)
  } catch {
    return []
  }
}
```

The page doesn't need its own try/catch — a backend outage just renders an empty state.
**Write** helpers are the opposite: they throw or return a result object so the UI can
surface the failure (a payment or a moderation action must never fail silently). Note
that an RLS-denied `.update()` / `.insert()` returns **zero rows, not an error** — if the
row count matters, `.select()` the result and check it's non-empty.

## React contexts (client state)

All providers are mounted once in `app/layout.tsx`; consumers must be client components.

| Context                         | Purpose                                             |
| ------------------------------- | --------------------------------------------------- |
| `lib/auth-context.tsx`          | Supabase auth (current user, sign in/up/out, reset) |
| `lib/cart-context.tsx`          | Cart line items, totals, discount code              |
| `lib/wishlist-context.tsx`      | Wishlist (localStorage for guests, DB for users)    |
| `lib/presave-context.tsx`       | "Notify me when this drops" tracking                |
| `lib/notifications-context.tsx` | In-app notifications bell                           |
| `lib/chatbot-context.tsx`       | FAQ chatbot state                                   |
| `lib/i18n/client.tsx`           | `LocaleProvider` + the `useLocale()` hook           |

There is **no theme/dark-mode provider** — the app currently ships a single light
palette (see [design-system.md](design-system.md)).

## i18n (en / nl)

- Server: `lib/i18n/server.ts` (`getLocale()` for Server Components / the root layout).
- Client: `lib/i18n/client.tsx` exposes `useLocale()` for client components.
- Dictionaries live in `lib/i18n/dictionaries.ts`. The `en` object is the canonical
  shape; `nl` is typed against it so TypeScript catches missing or misnamed keys.
- Locale comes from a cookie. Brand strings that stay English in every locale (e.g. the
  `Never Explain Anything.` tagline) are marked with a comment in `dictionaries.ts`.

## Styling

Use the semantic Tailwind tokens (`bg-background`, `text-foreground`, `bg-muted`,
`text-muted-foreground`, `border`, …) rather than hard-coded `bg-white` / `text-black`,
unless the surface is intentionally fixed (e.g. text over a dark hero image). Tokens and
the type/radius scale are documented in [design-system.md](design-system.md).

Note: `prettier-plugin-tailwindcss` is intentionally **not** installed (it would churn
class order across the copied shadcn UI), so class order is hand-managed — don't reorder
classes gratuitously.
