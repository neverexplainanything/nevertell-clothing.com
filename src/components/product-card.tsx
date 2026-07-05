'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { WishlistButton } from '@/components/wishlist-button'
import { useLocale } from '@/lib/i18n/client'
import { getTotalStock, isProductLowStock, isProductSoldOut } from '@/lib/inventory'
import type { Product } from '@/lib/products'

export function ProductCard({ product }: { product: Product }) {
  const { t, formatPrice } = useLocale()
  const totalStock = getTotalStock(product)
  const soldOut = isProductSoldOut(product)
  const lowStock = isProductLowStock(product)
  const status = product.status ?? 'available'
  // Stock badges (sold-out / low-stock) don't apply to unreleased items —
  // they'd contradict the Pre-order / Coming Soon signal.
  const isUnreleased = status === 'preorder' || status === 'coming-soon'
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-lg bg-muted aspect-[3/4]">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {status === 'preorder' && (
            <Badge className="bg-accent text-accent-foreground hover:bg-accent text-xs">
              {t.product.preorderBadge}
            </Badge>
          )}
          {status === 'coming-soon' && (
            <Badge variant="secondary" className="text-xs">
              {t.product.comingSoonBadge}
            </Badge>
          )}
          {product.earlyAccess && (
            <Badge className="bg-foreground text-background hover:bg-foreground gap-1 text-xs">
              <Lock className="h-3 w-3" />
              {t.product.earlyAccessBadge}
            </Badge>
          )}
          {product.isNew && !isUnreleased && (
            <Badge className="bg-foreground text-background hover:bg-foreground text-xs">
              {t.product.new}
            </Badge>
          )}
          {product.onSale && !isUnreleased && (
            <Badge variant="destructive" className="text-xs">
              {t.product.sale}
            </Badge>
          )}
          {!isUnreleased &&
            (soldOut ? (
              <Badge variant="secondary" className="text-xs">
                {t.product.soldOut}
              </Badge>
            ) : lowStock && totalStock !== null ? (
              <Badge variant="destructive" className="text-xs">
                {t.product.onlyXLeft.replace('{count}', String(totalStock))}
              </Badge>
            ) : null)}
        </div>
        <WishlistButton productId={product.id} className="absolute top-3 right-3" />
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="text-sm font-medium group-hover:underline underline-offset-2">
          {product.name}
        </h3>
        <p className="text-xs text-muted-foreground capitalize">{product.subcategory}</p>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{formatPrice(product.price)}</span>
          {product.originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
