'use client'

import { useState, type FormEvent } from 'react'
import { BellRing, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLocale } from '@/lib/i18n/client'
import { createStockReminder } from '@/lib/api'
import type { Product } from '@/lib/products'

type Props = {
  product: Product
  size: string
}

export function RestockNotify({ product, size }: Props) {
  const { t } = useLocale()
  const labels = t.product

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ email: string } | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(labels.notifyInvalidEmail)
      return
    }

    setSubmitting(true)
    const result = await createStockReminder({
      productId: product.id,
      size,
      email: trimmed,
    })
    setSubmitting(false)

    if (result.ok) {
      setSuccess({ email: trimmed })
      return
    }

    setError(
      result.reason === 'invalid_email' ? labels.notifyInvalidEmail : labels.notifyErrorGeneric
    )
  }

  if (success) {
    return (
      <div className="rounded-lg border bg-muted/40 p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <Check className="h-4 w-4" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium">{labels.notifySuccessTitle}</p>
            <p className="text-sm text-muted-foreground">
              {labels.notifySuccessBody.replace('{email}', success.email).replace('{size}', size)}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border bg-muted/40 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-background">
          <BellRing className="h-4 w-4" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium">{labels.notifyTitle}</p>
          <p className="text-sm text-muted-foreground">
            {labels.notifyBody.replace('{size}', size)}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          aria-label={labels.notifyEmailPlaceholder}
          placeholder={labels.notifyEmailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-10 sm:flex-1"
          aria-invalid={error ? true : undefined}
        />
        <Button type="submit" size="lg" disabled={submitting} className="sm:w-auto">
          <BellRing className="h-4 w-4" />
          {submitting ? labels.notifying : labels.notifyCta}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
