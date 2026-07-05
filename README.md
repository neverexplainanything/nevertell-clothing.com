# nevertell-clothing.com

Nevertell — official storefront. A Next.js 16 storefront (catalogue, cart,
checkout, customer accounts, reviews, returns) with a custom admin panel, backed
by Supabase (Postgres + Auth + Storage + Edge Functions) and deployed on Vercel.

Nevertell is a brand of **Never Explain Anything B.V.**

> Coding agent? Read [`AGENTS.md`](./AGENTS.md) first.

Deeper developer docs live in [`docs/`](./docs/) — architecture, frontend, backend,
deployment, credentials, and the [design system](./docs/design-system.md) (colours &
typography).

## Architecture

```mermaid
flowchart TB
    subgraph Browser
        UI["Next.js UI<br/>(Server + Client Components)"]
    end
    subgraph Vercel["Vercel"]
        RSC["Server Components<br/>Server Actions · /auth/confirm route"]
        PROXY["src/proxy.ts<br/>(session refresh)"]
    end
    subgraph Supabase["Supabase"]
        PG[("Postgres<br/>tables · RLS · triggers · RPCs")]
        AUTH["Auth<br/>(email / password)"]
        STORE["Storage<br/>(product-images · media)"]
        FN["Edge Functions<br/>(send-email)"]
    end

    UI -->|"anon reads · authed writes"| PG
    UI -->|"sign in / up / reset"| AUTH
    RSC -->|"public catalogue reads"| PG
    PROXY -->|"getUser() / cookie rotation"| AUTH
    AUTH -. "email links" .-> RSC
    PG -->|"pg_net / server call"| FN

    classDef sb fill:#3ecf8e22,stroke:#3ecf8e;
    class PG,AUTH,STORE,FN sb;
```

Access control lives entirely in **Postgres Row Level Security** — the `anon` and
`authenticated` roles hold broad table grants, so RLS policies (not the app) are
the security boundary. Business rules that can't be trusted to the browser
(order repricing, discount validation, stock guards, the review purchase-gate)
run as **Postgres triggers**. See [`AGENTS.md`](./AGENTS.md) for the invariants.

### Supabase client layer (`src/lib/supabase/`)

| Client           | File        | Use                                                                       |
| ---------------- | ----------- | ------------------------------------------------------------------------- |
| Anon (stateless) | `anon.ts`   | Public reads (products, categories, hero, settings). Safe in RSC + build. |
| Server (cookies) | `server.ts` | Authed Server Components / Actions / route handlers.                      |
| Browser          | `client.ts` | Authed Client Components + the client-side data layer.                    |

Postgres columns are `snake_case`; the `toX()` mappers in `src/lib/api.ts` and
`src/lib/admin-api.ts` translate to the `camelCase` domain types the UI expects.

## Auth & email flows

Signup confirmation and password recovery links land on a route handler that
verifies the one-time token (establishing a session), then forward to the app.

```mermaid
sequenceDiagram
    participant U as User
    participant App as Next.js
    participant Auth as Supabase Auth
    participant Mail as Inbox (Mailpit locally)

    U->>App: sign up / request reset
    App->>Auth: signUp / resetPasswordForEmail
    Auth-->>Mail: email w/ link to /auth/confirm?token_hash&type&next
    U->>App: click link
    App->>Auth: verifyOtp(token_hash, type)
    Auth-->>App: session cookie set
    App-->>U: redirect to next (/verify/done or /reset-password/set)
```

## Order creation (server-side anti-tamper)

Prices, discounts and totals from the browser are never trusted. `createOrder`
calls a `SECURITY DEFINER` RPC (so guest checkout gets its row back without a
guest-readable orders surface), and a `BEFORE INSERT` trigger re-derives
everything from the catalogue.

```mermaid
flowchart LR
    A["createOrder()"] --> B["create_order RPC<br/>(sets user_id = auth.uid())"]
    B --> C{{"orders_before_insert trigger"}}
    C --> C1["reprice each line from products"]
    C --> C2["recompute subtotal"]
    C --> C3["re-validate discount<br/>(active · expiry · min · once-per-customer)"]
    C --> C4["stock guard<br/>(reject oversell)"]
    C --> C5["force status = pending"]
    C --> D["INSERT"]
    D --> E{{"orders_after_insert"}}
    E --> F["decrement stock_by_size"]
    D --> G["return order row"]
```

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind v4** + shadcn/ui on **`@base-ui/react`** (not Radix — use the
  `render` prop, not `asChild`)
- **Supabase** — Postgres, Auth, Storage, Edge Functions
- **Bun** package manager · **Prettier** + **ESLint** · **Vercel** hosting

## Project structure

```
├── src/
│   ├── app/            # routes (storefront + /admin/* + /auth/confirm)
│   ├── components/     # UI
│   ├── lib/
│   │   ├── supabase/   # anon / server / client / env
│   │   ├── api.ts      # storefront data layer
│   │   ├── admin-api.ts# admin data layer (runs as the admin user via RLS)
│   │   └── *-context.tsx
│   └── proxy.ts        # Supabase session refresh (Next 16 "proxy")
├── supabase/
│   ├── migrations/     # numbered SQL — schema, RLS, triggers, RPCs
│   ├── functions/      # Edge Functions (send-email)
│   └── templates/      # auth email templates
└── scripts/seed.ts     # seed catalogue (uses the service-role key)
```

## Running locally

Requires **Docker** (for the local Supabase stack) and **Bun**.

```bash
make install                 # bun install
make db-start                # boots local Postgres/Auth/Storage, applies migrations
cp .env.local.example .env.local   # fill in the printed URL + keys (see below)
make seed                    # populate products + categories
make dev                     # http://localhost:3000
```

`make db-start` (i.e. `bunx supabase start`) prints an `API URL`, `anon key`, and
`service_role key`. Put the first two into `NEXT_PUBLIC_SUPABASE_URL` /
`NEXT_PUBLIC_SUPABASE_ANON_KEY` and the service-role key into
`SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. Signup/reset emails are captured by
Mailpit at http://localhost:54324; Studio is at http://localhost:54323.

Run `make check` (format-check + type-check + lint) before committing.

## Deploying

| Env var                         | Where                             | Exposed to browser |
| ------------------------------- | --------------------------------- | ------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase → Project Settings → API | yes                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | yes                |
| `SUPABASE_SERVICE_ROLE_KEY`     | Supabase → Project Settings → API | **no**             |

- **Supabase:** create a project → `bunx supabase link` → `bunx supabase db push`.
  For transactional email, `bunx supabase functions deploy send-email` and
  `bunx supabase secrets set RESEND_API_KEY=… EMAIL_FROM=…`.
- **Vercel:** import the repo (the Next app is at the root — no config needed) and
  set the three env vars above. Pushing to `main` triggers the deploy.
