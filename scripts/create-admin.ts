/**
 * Create (or promote) a local admin user for testing the /admin panel.
 * Usage: bun run create-admin [email] [password]
 *
 * Credentials come from (highest priority first): CLI args → ADMIN_EMAIL /
 * ADMIN_PASSWORD in the environment (Bun auto-loads .env.local) → built-in
 * defaults. Supabase config is read from NEXT_PUBLIC_SUPABASE_URL / SUPABASE_URL
 * + SUPABASE_SERVICE_ROLE_KEY.
 *
 * Uses the service-role key to create a pre-confirmed user (no email step) and
 * set profiles.is_admin = true. If the email already exists, it's promoted (and
 * its password reset to the given one).
 *
 * Intended for local dev only — never run this against production.
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_SERVICE_ROLE_KEY (printed by `bunx supabase start`).')
  process.exit(1)
}

const email = process.argv[2] ?? process.env.ADMIN_EMAIL ?? 'admin@nevertell.test'
const password = process.argv[3] ?? process.env.ADMIN_PASSWORD ?? 'nevertell-admin'
const name = process.env.ADMIN_NAME ?? 'Store Admin'

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function main() {
  let userId: string

  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  })

  if (error) {
    // Likely already registered — look the user up via their profile (id ==
    // auth user id) and reset the password so the given credentials work.
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()
    if (!profile) throw error
    userId = profile.id
    await supabase.auth.admin.updateUserById(userId, { password, email_confirm: true })
    console.log(`Existing user ${email} found — promoting to admin.`)
  } else {
    userId = created.user.id
    console.log(`Created user ${email}.`)
  }

  // The on_auth_user_created trigger already inserted the profile row.
  const { error: promoteError } = await supabase
    .from('profiles')
    .update({ is_admin: true, verified: true, name })
    .eq('id', userId)
  if (promoteError) throw promoteError

  console.log('\n✅ Admin ready. Sign in at /  (then visit /admin)')
  console.log(`   email:    ${email}`)
  console.log(`   password: ${password}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
