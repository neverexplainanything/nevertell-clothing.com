# Nevertell — docs

Developer documentation for the Nevertell storefront. The top-level
[`README.md`](../README.md) covers the quickstart, the architecture diagrams, and the
deploy env table; [`AGENTS.md`](../AGENTS.md) is the dense rules-of-the-road for anyone
(human or agent) writing code here. The files in this directory go deeper into how the
system is wired together and how to extend it.

## Contents

- [**architecture.md**](architecture.md) — how the Next.js frontend and Supabase backend
  fit together; the request flow; what state lives where.
- [**frontend.md**](frontend.md) — Next.js 16 App Router conventions, the `@base-ui/react`
  component pattern, React contexts, i18n, and the data-fetching shape.
- [**backend.md**](backend.md) — Supabase Postgres: the migration workflow, the RLS
  security model, the triggers/RPCs that hold business logic, Edge Functions, and the
  main tables.
- [**deployment.md**](deployment.md) — how a code change reaches production on Vercel +
  Supabase, and how to roll back.
- [**credentials.md**](credentials.md) — every secret the project needs, where it's used,
  and how to (re)create it.
- [**design-system.md**](design-system.md) — the brand palette, semantic colour tokens,
  typography (Zed Mono), and radius scale.

## Related references

- [`../AGENTS.md`](../AGENTS.md) — the security invariants (read before touching RLS,
  auth, orders, or the admin panel) and the conventions the codebase enforces.
- [`../README.md`](../README.md) — quickstart, mermaid architecture diagrams, and the
  Vercel/Supabase env table.
- The authoritative Next.js reference for the installed version ships in
  `node_modules/next/dist/docs/` — it matches what's actually running.
