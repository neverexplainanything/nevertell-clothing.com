'use client'

import { useState } from 'react'
import { ShoppingBag, Check, CalendarClock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/lib/cart-context'
import { useLocale } from '@/lib/i18n/client'
import { getSizeStock, isSizeOutOfStock } from '@/lib/inventory'
import type { Product } from '@/lib/products'

type AddToCartProps = {
  product: Product
  selectedSize: string
  // When true, the CTA is labelled "Pre-order" and shows a hint about the
  // release date below. The underlying cart action is identical — pre-order
  // semantics are conveyed by the product's `status` field at checkout time.
  preorder?: boolean
}

export function AddToCart({ product, selectedSize, preorder = false }: AddToCartProps) {
  const { items, addItem } = useCart()
  const { t, formatDate } = useLocale()
  const [added, setAdded] = useState(false)

  const oos = selectedSize ? isSizeOutOfStock(product, selectedSize) : false
  const cap = selectedSize ? getSizeStock(product, selectedSize) : null
  const inCart =
    items.find((i) => i.product.id === product.id && i.size === selectedSize)?.quantity ?? 0
  const atCap = cap !== null && inCart >= cap

  function handleAddToCart() {
    if (!selectedSize || oos || atCap) return
    addItem(product, selectedSize)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full"
        onClick={handleAddToCart}
        disabled={!selectedSize || added || oos || atCap}
      >
        {added ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            {t.product.addedToBag}
          </>
        ) : oos ? (
          <>{t.product.outOfStock}</>
        ) : preorder ? (
          <>
            <CalendarClock className="mr-2 h-4 w-4" />
            {selectedSize ? t.product.preorderCta : t.product.selectSize}
          </>
        ) : (
          <>
            <ShoppingBag className="mr-2 h-4 w-4" />
            {selectedSize ? t.product.addToBag : t.product.selectSize}
          </>
        )}
      </Button>
      {preorder && (
        <p className="text-xs text-muted-foreground">
          {product.releaseDate
            ? t.product.preorderHint.replace('{date}', formatDate(product.releaseDate, true))
            : t.product.preorderHintNoDate}
        </p>
      )}
    </div>
  )
}
