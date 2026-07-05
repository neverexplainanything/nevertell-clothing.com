# Credentials & tokens

Every secret this project needs, where it's used, and how to (re)create it. Local values
live in `.env.local` (gitignored — copy from [`.env.local.example`](../.env.local.example));
production values are set in the Vercel and Supabase dashboards.

> Adding a new required env var? Update `.env.local.example` **and** the deploy table in
> [`../README.md`](../README.md) in the same change.

## At a glance

| Key                             | Used by                                     | Stored in                          | Browser-exposed | Rotation            |
| ------------------------------- | ------------------------------------------- | ---------------------------------- | --------------- | ------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Every Supabase client (RSC, browser, proxy) | `.env.local` + Vercel              | yes             | Never (project URL) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon + authed clients (RLS-scoped)          | `.env.local` + Vercel              | yes             | On project rotate   |
| `SUPABASE_SERVICE_ROLE_KEY`     | Seed script + Edge Functions (bypasses RLS) | `.env.local` + Vercel (+ Supabase) | **no**          | On project rotate   |
| `RESEND_API_KEY`                | `send-email` Edge Function                  | Supabase Function secrets          | no              | At will             |
| `EMAIL_FROM`                    | `send-email` (From address)                 | Supabase Function secrets          | no              | At will             |
| `ADMIN_EMAIL`                   | `make create-admin` (local dev only)        | `.env.local` only                  | no              | At will             |
| `ADMIN_PASSWORD`                | `make create-admin` (local dev only)        | `.env.local` only                  | no              | At will             |

The two `NEXT_PUBLIC_` keys are safe to ship to the browser — they only ever act within
RLS. The **service-role key is the one true secret**: it bypasses RLS entirely, so it
must never appear in client code or in an `NEXT_PUBLIC_` var.

---

## Supabase API keys

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

- **Local:** printed by `make db-start` (`bunx supabase start`). Paste the API URL + anon
  key into the `NEXT_PUBLIC_` vars and the service-role key into
  `SUPABASE_SERVICE_ROLE_KEY`.
- **Production:** Supabase dashboard → **Project Settings → API**. Set all three in Vercel
  → Project Settings → Environment Variables. Keep `SUPABASE_SERVICE_ROLE_KEY` out of any
  `NEXT_PUBLIC_` var.
- **Rotate:** Project Settings → API → _roll_ the keys, then update Vercel and any
  Function secrets. Rolling invalidates the old anon + service-role keys.

## Resend (email)

`RESEND_API_KEY`, `EMAIL_FROM`. Only the `send-email` Edge Function reads these — the app
sends **no** email directly, and the function no-ops without the key.

1. Create an API key at <https://resend.com> and verify your sending domain.
2. `bunx supabase secrets set RESEND_API_KEY=… EMAIL_FROM="Nevertell <hello@your-domain>"`.

(Supabase's own auth emails — signup confirm, password reset — are sent by Supabase Auth
using the `supabase/templates/`, not by this function.)

## Local admin seed

`ADMIN_EMAIL`, `ADMIN_PASSWORD`. Read by `make create-admin` (`scripts/create-admin.ts`)
to create a pre-confirmed local user with `profiles.is_admin = true`, so you can reach
`/admin` on a fresh local DB. CLI args override the env values. **Local dev only** — it
uses the service-role key and is not part of any production flow.
