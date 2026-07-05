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

## Initial setup

First-time production setup for a fresh clone. For day-to-day local work, skip to
[Running locally](#running-locally).

### 1. GitHub

The repo already lives at
[`never-explain-anything/nevertell-clothing.com`](https://github.com/never-explain-anything/nevertell-clothing.com).
If you're starting from a fresh clone, push your work:

```bash
git push origin main
```

---

### 2. Renovate (dependency updates)

1. Go to [github.com/apps/renovate](https://github.com/apps/renovate) → **Install** → select the `nevertell-clothing.com` repository
2. Merge the one-time **"Configure Renovate"** PR that opens to confirm `renovate.json`

From then on, Renovate opens PRs on **Monday before 06:00 (Amsterdam time)** when
newer versions are available. Dev-dependency bumps auto-merge; `next`, `react`,
and `react-dom` always need a manual review.

---

### 3. Supabase

1. Go to [supabase.com](https://supabase.com) → **New project**
   - Name: `nevertell-clothing`
   - Region: **Frankfurt (eu-central-1)**
   - Set a strong database password (save it somewhere safe)

2. **Link the CLI and push the schema** — this applies every migration in
   `supabase/migrations/` in order (schema, RLS, triggers, RPCs):

   ```bash
   bunx supabase link --project-ref <your-project-ref>
   bunx supabase db push
   ```

3. **Configure auth URLs** — go to **Authentication → URL Configuration**
   - **Site URL:** `https://nevertell-clothing.com`
   - **Redirect URLs:** add `https://nevertell-clothing.com/auth/confirm` (the
     one-time-token route that completes signup confirmation and password reset)

4. **Upload the email templates** — in **Authentication → Email Templates**, paste
   the contents of `supabase/templates/` for the Confirm-signup and Reset-password
   emails (they link to `/auth/confirm?token_hash&type&next`).

5. **Deploy the email Edge Function** (transactional email via Resend):

   ```bash
   bunx supabase functions deploy send-email
   bunx supabase secrets set RESEND_API_KEY=… EMAIL_FROM='Nevertell <hello@nevertell-clothing.com>'
   ```

   Get `RESEND_API_KEY` from [resend.com](https://resend.com) (verify the sending
   domain there first). Without it, `send-email` logs and no-ops instead of sending.

6. **Get your API keys** — go to **Settings → API**
   - Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - Copy **anon / public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Copy **service_role** key (click the eye icon) → `SUPABASE_SERVICE_ROLE_KEY` (**server-only**)

---

### 4. Seed the catalogue

Populate products + categories against the new project (uses the service-role key
to bypass RLS):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
make seed
```

---

### 5. Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New → Project**
2. Import the `nevertell-clothing.com` GitHub repository (the Next app is at the
   root — framework auto-detected as **Next.js**, no config needed)
3. Under **Environment Variables**, add:

   | Name                            | Value                        | Exposed to browser |
   | ------------------------------- | ---------------------------- | ------------------ |
   | `NEXT_PUBLIC_SUPABASE_URL`      | `https://<ref>.supabase.co`  | yes                |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / public key            | yes                |
   | `SUPABASE_SERVICE_ROLE_KEY`     | service_role key             | **no**             |

4. Click **Deploy**. Pushing to `main` triggers every subsequent deploy.

---

### 6. Domain

1. In Vercel → **Settings → Domains → Add**, enter `nevertell-clothing.com` (and
   `www.nevertell-clothing.com` if you want the redirect). Vercel shows the DNS
   records to create.
2. At your DNS provider, add the records Vercel gives you (an apex `A` record and a
   `www` `CNAME`, or a `CNAME` to `cname.vercel-dns.com`).

> If your DNS is on Cloudflare, set the records to **DNS only (grey cloud)** — a
> proxied record blocks Vercel's SSL certificate provisioning.

3. Once the domain shows a green checkmark, update the Supabase **Site URL** /
   **Redirect URLs** (step 3.3) to match, if they weren't already the live domain.

---

### 7. Create the first admin

There's no production admin-creation script (`make create-admin` is local-only).
Instead:

1. Sign up through the live storefront with your email + password, and confirm via
   the email link
2. Promote yourself in Supabase → **SQL Editor**:

   ```sql
   UPDATE profiles SET is_admin = true WHERE email = 'your@email.com';
   ```

3. Visit `nevertell-clothing.com/admin` — RLS grants `is_admin()` full access to
   the admin panel.

---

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
