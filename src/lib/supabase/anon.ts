import { createClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

// Stateless anonymous client for public catalogue reads (products, categories,
// hero, store settings). It never touches cookies, so it works identically in
// Server Components, Route Handlers, and at build time inside
// generateStaticParams — contexts where the cookie-aware server client can't run.
//
// A single shared instance is fine: there's no per-user session to isolate.
export const supabaseAnon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    // Distinct storage key so this stateless client doesn't collide with the
    // session-bearing browser client's GoTrue instance ("Multiple GoTrueClient
    // instances" warning / shared-storage undefined behaviour).
    storageKey: 'sb-nevertell-anon',
  },
})
