import { cookies } from 'next/headers'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

// Cookie-aware server client for Server Components, Route Handlers, and Server
// Actions that act on behalf of the signed-in user. Reads/writes the session
// cookie so RLS sees auth.uid(). In Next.js 16 cookies() is async.
//
// Note: from a plain Server Component the cookie store is read-only, so setAll
// is a best-effort no-op there (session refresh happens in middleware / route
// handlers). Wrapped in try/catch to stay safe in read-only contexts.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Called from a Server Component render — safe to ignore; middleware
          // is responsible for persisting refreshed tokens.
        }
      },
    },
  })
}
