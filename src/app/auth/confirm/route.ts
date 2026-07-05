import { type NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/supabase/server'

// Email link target for signup confirmation and password recovery. Verifies the
// one-time token, which establishes a session cookie, then forwards to the app
// page named by `next`. The email templates (supabase/templates/*.html) build
// the link with token_hash + type + next.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = searchParams.get('next') ?? '/'

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Invalid or expired link — forward to the target anyway so the page surfaces
  // the failure (the reset form's updateUser will error with no session; the
  // verify page checks email_confirmed_at and shows its error state).
  return NextResponse.redirect(`${origin}${next}?error=invalid_link`)
}
