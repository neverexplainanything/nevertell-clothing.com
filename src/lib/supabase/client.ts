import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

// Browser client for Client Components and the client-side data layer. Persists
// the session in cookies (shared with the server client) so auth state survives
// navigation and is readable during SSR. Replaces PocketBase's LocalAuthStore.
//
// Memoised: createBrowserClient must run in the browser, and a single instance
// keeps one auth/session listener for the tab.
let browserClient: SupabaseClient | null = null

export function getSupabaseBrowserClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return browserClient
}
