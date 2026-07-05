'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { AddToCart } from '@/components/add-to-cart'
import { PresaveButton } from '@/components/presave-button'
import { RestockNotify } from '@/components/restock-notify'
import { useLocale } from '@/lib/i18n/client'
import { getSizeStock, isSizeLowStock, isSizeOutOfStock } from '@/lib/inventory'
import type { Product } from '@/lib/products'

export function SizeSelector({ product }: { product: Product }) {
  const [selectedSize, setSelectedSize] = useState('')
  const { t } = useLocale()
  const status = product.status ?? 'available'

  // Coming-soon items skip size selection entirely — sizing isn't a meaningful
  // choice when the product hasn't dropped. Pre-save is a product-level
  // interest signal, so we render just that CTA.
  if (status === 'coming-soon') {
    return <PresaveButton product={product} />
  }

  const selectedStock = selectedSize ? getSizeStock(product, selectedSize) : null
  const selectedLow = selectedSize && isSizeLowStock(product, selectedSize)
  const selectedOOS = selectedSize ? isSizeOutOfStock(product, selectedSize) : false
  // Every size sold out — surface the restock prompt up front so the customer
  // doesn't have to discover it by clicking a struck-through size.
  const allSizesOut =
    product.sizes.length > 0 && product.sizes.every((s) => isSizeOutOfStock(product, s))

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium mb-2">
          {t.product.size}
          {selectedSize && (
            <span className="ml-2 text-muted-foreground font-normal">{selectedSize}</span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((size) => {
            const oos = isSizeOutOfStock(product, size)
            return (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                aria-pressed={selectedSize === size}
                aria-label={oos ? `${size} — ${t.product.outOfStock}` : size}
                className={cn(
                  'flex h-10 min-w-[2.5rem] items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors',
                  oos
                    ? selectedSize === size
                      ? 'border-foreground bg-background text-muted-foreground line-through'
                      : 'border-dashed border-border bg-background text-muted-foreground/60 line-through hover:border-foreground hover:text-muted-foreground'
                    : selectedSize === size
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-background hover:border-foreground'
                )}
              >
                {size}
              </button>
            )
          })}
        </div>
        {selectedOOS && (
          <p className="mt-2 text-sm text-muted-foreground">{t.product.sizeUnavailable}</p>
        )}
        {!selectedOOS && selectedLow && selectedStock !== null && (
          <p className="mt-2 text-sm text-destructive">
            {t.product.onlyXLeftInSize
              .replace('{count}', String(selectedStock))
              .replace('{size}', selectedSize)}
          </p>
        )}
      </div>
      {selectedSize && selectedOOS ? (
        <RestockNotify key={selectedSize} product={product} size={selectedSize} />
      ) : !selectedSize && allSizesOut ? (
        <p className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
          {t.product.soldOutPickSize}
        </p>
      ) : (
        <AddToCart product={product} selectedSize={selectedSize} preorder={status === 'preorder'} />
      )}
    </div>
  )
}
