import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { SITE_ACCESS_COOKIE } from '@/lib/site-lock'

// Refreshes the Supabase auth token on every request and writes the rotated
// cookies onto the response, so Server Components always see a valid session.
// Required by @supabase/ssr. Do not run other logic between creating the client
// and calling getUser(). (Next.js 16 "proxy" convention — formerly middleware.)
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  await supabase.auth.getUser()

  // Site access gate. When an admin has locked the storefront, every request
  // outside the exempt prefixes must carry a valid unlock token (or be an admin,
  // resolved server-side by the site_gate RPC). Runs after getUser() so the RPC
  // sees the caller's session. Fails open on any error — a locked-out storefront
  // on a transient DB hiccup is worse than a briefly-open one.
  const { pathname } = request.nextUrl
  if (!isGateExempt(pathname)) {
    try {
      const token = request.cookies.get(SITE_ACCESS_COOKIE)?.value ?? null
      const { data: allowed } = await supabase.rpc('site_gate', { p_token: token })
      if (allowed === false) {
        const url = request.nextUrl.clone()
        url.pathname = '/locked'
        url.search = ''
        url.searchParams.set('next', pathname + request.nextUrl.search)
        const redirect = NextResponse.redirect(url)
        // Carry the rotated Supabase auth cookies over onto the redirect.
        for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
        return redirect
      }
    } catch {
      // Fail open — see note above.
    }
  }

  return response
}

// Paths that must stay reachable while the site is locked, so admins and the
// email/reset flows never get trapped: the gate page itself, all auth routes,
// and password reset. Admins are additionally let through everywhere by
// site_gate (it checks is_admin()).
const GATE_EXEMPT_PREFIXES = ['/locked', '/auth', '/reset-password']

function isGateExempt(pathname: string): boolean {
  return GATE_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
  )
}

export const config = {
  matcher: [
    // Everything except Next internals and static asset file extensions.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
