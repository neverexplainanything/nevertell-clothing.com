'use client'

import { useState } from 'react'
import { Bell, Check, CalendarClock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePresave } from '@/lib/presave-context'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'
import type { Product } from '@/lib/products'

// Primary CTA shown on the PDP for products with status="coming-soon".
// Toggles a per-user (or per-browser for guests) interest record so the
// release-transition hook can notify them when the item drops.
export function PresaveButton({ product }: { product: Product }) {
  const { has, toggle } = usePresave()
  const { user } = useAuth()
  const { t, formatDate } = useLocale()
  const [busy, setBusy] = useState(false)
  const saved = has(product.id)

  async function handleClick() {
    if (busy) return
    setBusy(true)
    try {
      await toggle(product.id)
    } finally {
      setBusy(false)
    }
  }

  const hint = product.releaseDate
    ? t.product.presaveHintWithDate.replace('{date}', formatDate(product.releaseDate, true))
    : t.product.presaveHint

  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full"
        variant={saved ? 'secondary' : 'default'}
        onClick={handleClick}
        disabled={busy}
        aria-pressed={saved}
      >
        {busy ? (
          t.product.presaveSaving
        ) : saved ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            {t.product.presavedCta}
          </>
        ) : (
          <>
            <Bell className="mr-2 h-4 w-4" />
            {t.product.presaveCta}
          </>
        )}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{hint}</span>
      </p>
      {!user && (
        <p className="text-[11px] text-muted-foreground/80">{t.product.presaveSignedOutHint}</p>
      )}
    </div>
  )
}
