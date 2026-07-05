'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useWishlist } from '@/lib/wishlist-context'
import { useLocale } from '@/lib/i18n/client'
import { getProductsByIds } from '@/lib/api'
import type { Product } from '@/lib/products'

export default function WishlistPage() {
  const { productIds, isLoading: wishlistLoading, remove } = useWishlist()
  const { t, formatPrice } = useLocale()
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(true)

  // Stable key from the wishlist set so we refetch only when the actual
  // membership changes, not on every set-identity change.
  const idsKey = useMemo(() => [...productIds].sort().join(','), [productIds])
  const lastFetchedKey = useRef<string | null>(null)

  useEffect(() => {
    if (wishlistLoading) return
    if (lastFetchedKey.current === idsKey) {
      setProductsLoading(false)
      return
    }
    let cancelled = false
    setProductsLoading(true)
    getProductsByIds([...productIds])
      .then((res) => {
        if (cancelled) return
        setProducts(res)
        lastFetchedKey.current = idsKey
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [idsKey, productIds, wishlistLoading])

  const count = productIds.size
  const isLoading = wishlistLoading || productsLoading

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{t.wishlist.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {isLoading
            ? t.wishlist.description
            : count === 0
              ? t.wishlist.description
              : count === 1
                ? t.wishlist.countOne
                : t.wishlist.countOther.replace('{count}', String(count))}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
          ))}
        </div>
      ) : count === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <Heart className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">{t.wishlist.empty}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.wishlist.emptyHint}</p>
          <Button className="mt-6" render={<Link href="/products" />}>
            {t.wishlist.browseProducts}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="group relative">
              <Link href={`/products/${product.slug}`} className="block">
                <div className="relative overflow-hidden rounded-xl bg-muted aspect-[3/4]">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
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
              <button
                type="button"
                onClick={() => remove(product.id)}
                aria-label={t.wishlist.removeAria}
                className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-input bg-background/90 backdrop-blur transition-colors hover:bg-background"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
