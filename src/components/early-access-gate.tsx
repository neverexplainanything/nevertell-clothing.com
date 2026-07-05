'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SizeSelector } from '@/components/size-selector'
import { AuthDialog } from '@/components/auth-dialog'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'
import type { Product } from '@/lib/products'

// Wraps the PDP purchase area. For products flagged `earlyAccess`, only
// signed-in customers get the normal size selector / add-to-cart; guests see
// a sign-in prompt instead. Non-early-access products pass straight through.
export function EarlyAccessGate({ product }: { product: Product }) {
  const { user, isLoading } = useAuth()
  const { t } = useLocale()
  const [dialogOpen, setDialogOpen] = useState(false)

  if (!product.earlyAccess) {
    return <SizeSelector product={product} />
  }

  // Don't flash the gate to a signed-in customer while auth rehydrates from
  // localStorage — mirror the UserMenu's loading placeholder approach.
  if (isLoading) {
    return <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
  }

  if (user && user.earlyAccessApproved) {
    return <SizeSelector product={product} />
  }

  // Signed-in but not on the allowlist: show a "pending approval" copy so the
  // customer knows what's blocking them, distinct from the sign-in prompt for
  // guests.
  if (user) {
    return (
      <div className="rounded-lg border border-dashed p-4">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">{t.product.earlyAccessPendingTitle}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t.product.earlyAccessPendingBody}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-lg border border-dashed p-4">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">{t.product.earlyAccessTitle}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t.product.earlyAccessBody}</p>
          </div>
        </div>
        <Button size="lg" className="mt-4 w-full" onClick={() => setDialogOpen(true)}>
          {t.product.earlyAccessSignIn}
        </Button>
      </div>
      <AuthDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}
