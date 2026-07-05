'use client'

import { useState, useTransition } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCart } from '@/lib/cart-context'
import { useLocale } from '@/lib/i18n/client'
import { validateDiscountCode, type DiscountResult } from '@/lib/api'
import type { Dictionary } from '@/lib/i18n/dictionaries'

function describeFailure(
  result: Extract<DiscountResult, { ok: false }>,
  t: Dictionary,
  formatPrice: (amount: number) => string
): string {
  switch (result.reason) {
    case 'not_found':
      return t.cart.codeNotValid
    case 'expired':
      return t.cart.codeExpired
    case 'min_subtotal':
      return t.cart.codeMinSubtotal.replace('{amount}', formatPrice(result.minSubtotal ?? 0))
    case 'error':
      return t.cart.codeError
  }
}

export function DiscountCodeForm() {
  const { totalPrice, discount, applyDiscount, removeDiscount } = useCart()
  const { t, formatPrice } = useLocale()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  if (discount) {
    return (
      <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm">
        <div>
          <span className="font-medium">{discount.code}</span>
          <span className="text-muted-foreground">
            {' '}
            · {discount.discountPercent}% {t.cart.percentOffApplied}
          </span>
        </div>
        <button
          type="button"
          onClick={removeDiscount}
          aria-label={t.cart.removeDiscountCode}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const value = code.trim()
    if (!value) return
    startTransition(async () => {
      const result = await validateDiscountCode(value, totalPrice)
      if (result.ok) {
        applyDiscount(result.discount)
        setCode('')
      } else {
        setError(describeFailure(result, t, formatPrice))
      }
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <label htmlFor="discount-code" className="text-sm text-muted-foreground">
        {t.cart.discountCode}
      </label>
      <div className="flex gap-2">
        <Input
          id="discount-code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            if (error) setError(null)
          }}
          placeholder={t.cart.enterCode}
          autoComplete="off"
          aria-invalid={error !== null}
          disabled={pending}
        />
        <Button type="submit" variant="outline" size="sm" disabled={pending || !code.trim()}>
          {pending ? t.cart.checking : t.cart.apply}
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
