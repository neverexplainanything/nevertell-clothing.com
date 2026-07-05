'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { BellRing, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'
import { getMyStockReminders, deleteStockReminder, type MyStockReminder } from '@/lib/api'

export default function RestockAlertsPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { t, formatDate } = useLocale()
  const labels = t.restockAlerts
  const [reminders, setReminders] = useState<MyStockReminder[] | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading || !user) return
    let cancelled = false
    getMyStockReminders().then((rows) => {
      if (!cancelled) setReminders(rows)
    })
    return () => {
      cancelled = true
    }
  }, [authLoading, user])

  async function cancel(id: string) {
    setRemoving(id)
    const ok = await deleteStockReminder(id)
    if (ok) setReminders((prev) => prev?.filter((r) => r.id !== id) ?? null)
    setRemoving(null)
  }

  const skeleton = (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
      ))}
    </div>
  )

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{labels.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{labels.subtitle}</p>
      </div>

      {authLoading ? (
        skeleton
      ) : !user ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <BellRing className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{labels.signInRequired}</p>
        </div>
      ) : reminders === null ? (
        skeleton
      ) : reminders.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <BellRing className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h2 className="font-medium mb-1">{labels.emptyTitle}</h2>
          <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">{labels.emptyBody}</p>
          <Button render={<Link href="/products" />}>{t.cart.continueShoppingCta}</Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {reminders.map((r) => (
            <li key={r.id} className="flex items-center gap-4 rounded-xl border bg-card p-3">
              <div className="relative h-16 w-12 flex-shrink-0 overflow-hidden rounded bg-muted">
                {r.productImage && (
                  <Image
                    src={r.productImage}
                    alt={r.productName}
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                {r.productSlug ? (
                  <Link href={`/products/${r.productSlug}`} className="font-medium hover:underline">
                    {r.productName}
                  </Link>
                ) : (
                  <span className="font-medium">{r.productName}</span>
                )}
                <p className="text-sm text-muted-foreground">
                  {t.cart.sizeLabel} {r.size}
                </p>
                <p className="text-xs text-muted-foreground">
                  {labels.addedOn.replace('{date}', formatDate(r.created))}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={removing === r.id}
                onClick={() => cancel(r.id)}
              >
                <X className="h-4 w-4" />
                {labels.cancel}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
