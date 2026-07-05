'use client'

import { useEffect, useState } from 'react'
import { Mail, X } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'

const COOLDOWN_SECONDS = 60
const DISMISS_KEY = 'verify-banner-dismissed'

function readDismissed(): boolean {
  if (typeof window === 'undefined') return true // SSR: render nothing on first paint
  return sessionStorage.getItem(DISMISS_KEY) === '1'
}

export function VerifyEmailBanner() {
  const { user, isLoading, requestVerification, refreshAuth } = useAuth()
  const { t } = useLocale()
  // Use session (not local) storage so the banner reappears on a new tab/visit —
  // verification is important enough to nag again next time but not so much
  // that we annoy mid-session. Lazy-init avoids a hydration-time setState.
  const [dismissed, setDismissed] = useState(readDismissed)
  const [cooldown, setCooldown] = useState(0)
  const [feedback, setFeedback] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  // When the user comes back to the tab (e.g. after clicking the verify link in
  // their email client), refresh the auth record so the banner disappears.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible') {
        refreshAuth()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refreshAuth])

  // Tick down the resend cooldown
  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  if (isLoading || !user || user.verified || dismissed) return null

  const email = typeof user.email === 'string' ? user.email : ''

  async function handleResend() {
    if (cooldown > 0 || feedback === 'sending' || !email) return
    setFeedback('sending')
    try {
      await requestVerification(email)
      setFeedback('sent')
      setCooldown(COOLDOWN_SECONDS)
    } catch {
      setFeedback('error')
    }
  }

  function handleDismiss() {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  const body = email ? t.verify.bannerBody.replace('{email}', email) : t.verify.bannerBodyNoEmail

  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-900">
      <div className="container mx-auto flex flex-col gap-2 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:gap-4 sm:px-6">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-medium leading-tight">{t.verify.bannerTitle}</p>
            <p className="text-xs leading-snug text-amber-800/90 mt-0.5 break-words">{body}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || feedback === 'sending'}
            className="rounded-md border border-amber-300 bg-white/70 px-2.5 py-1 text-xs font-medium hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {feedback === 'sending'
              ? t.verify.resending
              : cooldown > 0
                ? t.verify.cooldown.replace('{seconds}', String(cooldown))
                : t.verify.resend}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t.verify.dismiss}
            className="rounded-md p-1 hover:bg-amber-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {feedback === 'sent' && (
        <p className="container mx-auto px-4 sm:px-6 pb-1.5 text-xs text-emerald-700">
          {t.verify.resent}
        </p>
      )}
      {feedback === 'error' && (
        <p className="container mx-auto px-4 sm:px-6 pb-1.5 text-xs text-destructive">
          {t.verify.resendError}
        </p>
      )}
    </div>
  )
}
