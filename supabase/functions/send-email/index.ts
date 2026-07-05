// Transactional email sender (replaces PocketBase's emails.go mailer).
//
// A thin Edge Function that sends an email via Resend. It's the integration
// point for order-confirmation / shipped / contact-forward messages: call it
// from a server action, a webhook, or a Postgres trigger (via pg_net) with the
// service-role key. It's deliberately best-effort — matching the original
// hooks, a send failure never blocks the underlying write.
//
// Configure with `supabase secrets set RESEND_API_KEY=... EMAIL_FROM=...`.
// Without RESEND_API_KEY it logs and no-ops, so local dev works with no provider.
//
// Deploy: `bunx supabase functions deploy send-email`

interface EmailPayload {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
}

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const EMAIL_FROM = Deno.env.get('EMAIL_FROM') ?? 'Nevertell <onboarding@resend.dev>'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  let payload: EmailPayload
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'invalid JSON body' }, 400)
  }

  if (!payload.to || !payload.subject || !payload.html) {
    return json({ error: 'to, subject and html are required' }, 400)
  }

  // No provider configured — succeed as a no-op so local/dev never fails.
  if (!RESEND_API_KEY) {
    console.log(`[send-email] RESEND_API_KEY not set; skipping send to ${payload.to}`)
    return json({ ok: true, skipped: true })
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      reply_to: payload.replyTo,
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    console.error(`[send-email] provider error ${res.status}: ${detail}`)
    return json({ ok: false, error: 'provider_error' }, 502)
  }

  return json({ ok: true })
})

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
