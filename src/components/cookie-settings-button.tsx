'use client'

import { openCookieSettings } from '@/components/cookie-consent'

/**
 * Trigger that reopens the cookie banner so visitors can review or withdraw
 * their consent — GDPR Art. 7(3) requires this to be as easy as giving
 * consent in the first place. Used both as a plain footer link and, with a
 * custom `className`, as a button on the Cookie Policy page.
 */
export function CookieSettingsButton({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className={className ?? 'hover:text-foreground transition-colors'}
    >
      {label}
    </button>
  )
}
