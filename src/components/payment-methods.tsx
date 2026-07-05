'use client'

import { useEffect, useState } from 'react'
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/payment'
import { getEnabledPaymentMethods } from '@/lib/api'
import { cn } from '@/lib/utils'

// Accepted payment methods, rendered as monochrome text badges. Starts from
// the full catalogue (so server-rendered markup is stable) and then narrows to
// the methods the admin has left enabled in the Integrations panel.
//
// Text badges (rather than brand SVGs) keep this trademark-safe and match the
// site's text-forward aesthetic; swap in inline <svg> logos here when real
// brand assets are available.
export function PaymentMethods({ className }: { className?: string }) {
  const [enabled, setEnabled] = useState<PaymentMethod[]>(() => PAYMENT_METHODS.map((m) => m.id))

  useEffect(() => {
    getEnabledPaymentMethods().then(setEnabled)
  }, [])

  const methods = PAYMENT_METHODS.filter((m) => enabled.includes(m.id))

  return (
    <ul className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {methods.map((m) => (
        <li
          key={m.id}
          className="inline-flex h-7 items-center rounded-md border border-input bg-muted/40 px-2 text-[11px] font-semibold tracking-wide text-foreground/80"
        >
          {m.label}
        </li>
      ))}
    </ul>
  )
}
