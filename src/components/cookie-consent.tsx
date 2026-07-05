'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/lib/i18n/client'

// Exported so any future analytics / marketing scripts can gate themselves on
// the user's choice without re-deriving the key name.
export const COOKIE_CONSENT_KEY = 'nevertell-cookie-consent'
export type CookieConsent = 'accepted' | 'rejected'

// Custom event used to reopen the banner from elsewhere (e.g. the footer
// "Cookie settings" link). GDPR requires withdrawing consent to be as easy as
// giving it, so the choice must stay reachable after the first decision.
const REOPEN_EVENT = 'nevertell:open-cookie-settings'

// In-memory fallback for when localStorage is unavailable (Safari private mode,
// blocked storage). We must NOT silently assume consent in that case — consent
// has to be an affirmative action — but we also avoid nagging on every render
// within the same session by remembering the choice in this module variable.
let memoryConsent: CookieConsent | null = null

/**
 * Reopen the cookie banner so the visitor can review or change their choice.
 * Safe to call from any client component.
 */
export function openCookieSettings() {
  window.dispatchEvent(new Event(REOPEN_EVENT))
}

function readStored(): CookieConsent | null {
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY)
    if (raw === 'accepted' || raw === 'rejected') return raw
  } catch {
    // Storage blocked — fall back to whatever the visitor chose this session.
    return memoryConsent
  }
  return null
}

function writeStored(value: CookieConsent) {
  memoryConsent = value
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, value)
  } catch {
    // ignore — choice is still kept in memoryConsent for this session
  }
}

export function CookieConsent() {
  const { t } = useLocale()
  // Render nothing on the server and on first client paint so SSR and
  // hydration match. The actual storage check runs after mount; the banner
  // appears in a follow-up render for first-time visitors only.
  const [show, setShow] = useState(false)
  const [current, setCurrent] = useState<CookieConsent | null>(null)

  useEffect(() => {
    if (readStored() === null) setShow(true)

    // Reopening (footer link / Cookie Policy button) reads the latest stored
    // choice so the banner can show it before the visitor changes it.
    function reopen() {
      setCurrent(readStored())
      setShow(true)
    }
    window.addEventListener(REOPEN_EVENT, reopen)
    return () => window.removeEventListener(REOPEN_EVENT, reopen)
  }, [])

  if (!show) return null

  function decide(next: CookieConsent) {
    writeStored(next)
    setCurrent(next)
    setShow(false)
  }

  return (
    <div
      role="dialog"
      aria-label={t.cookies.title}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-2xl rounded-2xl border bg-card text-card-foreground shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:left-6"
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="flex-1 text-sm">
          <p className="font-semibold leading-tight">{t.cookies.title}</p>
          <p className="mt-1 text-xs text-muted-foreground leading-snug">
            {t.cookies.body}{' '}
            <Link
              href="/cookies"
              className="font-medium text-accent underline-offset-2 hover:underline"
            >
              {t.cookies.policyLinkLabel}
            </Link>
            .
          </p>
          {current && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              {current === 'accepted' ? t.cookies.accepted : t.cookies.rejected}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:flex-row-reverse">
          <Button onClick={() => decide('accepted')} size="sm">
            {t.cookies.accept}
          </Button>
          <Button variant="outline" onClick={() => decide('rejected')} size="sm">
            {t.cookies.reject}
          </Button>
        </div>
      </div>
    </div>
  )
}
