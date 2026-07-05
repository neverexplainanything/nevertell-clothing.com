'use client'

import { useState, type MouseEvent } from 'react'
import { Heart } from 'lucide-react'
import { useWishlist } from '@/lib/wishlist-context'
import { useLocale } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'

type Variant = 'icon' | 'pill'

interface WishlistButtonProps {
  productId: string
  variant?: Variant
  className?: string
}

// Used on cards (inside <Link>) and on the PDP. Always stops propagation +
// preventDefault so clicking the heart inside a card doesn't navigate.
export function WishlistButton({ productId, variant = 'icon', className }: WishlistButtonProps) {
  const { has, toggle } = useWishlist()
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const saved = has(productId)

  async function handleClick(e: MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      await toggle(productId)
    } finally {
      setBusy(false)
    }
  }

  const label = saved ? t.wishlist.removeAria : t.wishlist.addAria

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
          saved
            ? 'border-foreground bg-foreground text-background hover:bg-foreground/90'
            : 'border-input bg-background hover:bg-muted',
          busy && 'opacity-60',
          className
        )}
      >
        <Heart className={cn('h-4 w-4', saved && 'fill-current')} />
        <span>{saved ? t.wishlist.saved : t.wishlist.addAria}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-full border border-input bg-background/90 backdrop-blur transition-colors hover:bg-background',
        saved && 'border-foreground bg-foreground text-background hover:bg-foreground/90',
        busy && 'opacity-60',
        className
      )}
    >
      <Heart className={cn('h-4 w-4', saved && 'fill-current')} />
    </button>
  )
}
