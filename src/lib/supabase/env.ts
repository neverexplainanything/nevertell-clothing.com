// Centralised env access so a missing var fails loudly with a clear message
// instead of surfacing as an opaque "Invalid URL" deep inside supabase-js.

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

if (!rawUrl || !rawKey) {
  // Don't throw — the data layer wraps every call in try/catch and degrades
  // gracefully (empty catalogue) when Supabase is unreachable, and we want the
  // same behaviour when it's simply not configured yet (e.g. a prerender pass in
  // CI before env is wired). Warn so it's visible.
  console.warn(
    '[supabase] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are not set — data calls will return empty results.'
  )
}

// Fall back to the local dev URL / a placeholder key so createClient() always
// receives a parseable URL and never throws at module-construction time. Reads
// against a wrong endpoint simply fail and hit the data layer's try/catch.
export const SUPABASE_URL = rawUrl || 'http://127.0.0.1:54321'
export const SUPABASE_ANON_KEY = rawKey || 'anon-key-not-configured'
