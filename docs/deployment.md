# Deployment

Two managed platforms, no cluster to run: **Vercel** hosts the Next.js app, **Supabase**
hosts Postgres/Auth/Storage/Functions. Deploys are git-push driven for the frontend and
CLI-driven for the database.

```
┌─ git push to main ─┐        ┌─ Vercel ───────────────┐
│                    │  ───▶  │ build (bun) → deploy    │
│  (frontend code)   │        │ prod at nevertell-…com  │
└────────────────────┘        └────────────────────────┘

┌─ supabase/migrations ─┐     ┌─ Supabase project ─────┐
│  make db-push (manual) │──▶ │ schema · RLS · triggers │
└────────────────────────┘    └────────────────────────┘
```

The two are deployed **independently**. A schema change is not live just because the
frontend shipped — you must `make db-push` it. Conversely a migration is live the moment
you push it, before any frontend that depends on it. Sequence migrations that add
columns/tables **before** the frontend that reads them; keep them backward-compatible.

## Frontend — Vercel

Import the repo once (the Next app is at the repo root — no build config needed). Set the
env vars below in **Project Settings → Environment Variables**. After that, every push to
`main` triggers a production deploy; PR branches get preview deploys. `make deploy` is
just `git push origin main`.

| Env var                         | Source (Supabase → Project Settings → API) | Exposed to browser |
| ------------------------------- | ------------------------------------------ | ------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | Project URL                                | yes                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key                     | yes                |
| `SUPABASE_SERVICE_ROLE_KEY`     | service_role key                           | **no**             |

See [credentials.md](credentials.md) for what each secret does and how to rotate it.

## Database — Supabase CLI

```sh
bunx supabase link --project-ref <ref>   # once, connects the CLI to the project
make db-push                             # apply pending migrations (bunx supabase db push)
```

`db-push` applies only migrations not yet recorded in the project's
`schema_migrations`. Review with `make db-diff` first if the live schema might have
drifted.

## Email (transactional)

Deploy the Edge Function and set its secrets (skip if you don't need email — it no-ops
without the key):

```sh
bunx supabase functions deploy send-email
bunx supabase secrets set RESEND_API_KEY=… EMAIL_FROM=…
```

## How a code change reaches production

1. Open a PR. Vercel builds a preview; run `make check` locally (format + type + lint).
2. If the change needs schema, land the migration and `make db-push` it (backward
   compatible so the current prod frontend keeps working).
3. Merge to `main`. Vercel builds and promotes the new frontend to production.

**Rollback.** Frontend: redeploy the previous deployment from the Vercel dashboard, or
`git revert` and push. Database: migrations are forward-only — roll back by writing a new
migration that reverses the change (don't delete an applied migration file).
