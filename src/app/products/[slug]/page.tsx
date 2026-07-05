import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ProductGallery } from '@/components/product-gallery'
import { EarlyAccessGate } from '@/components/early-access-gate'
import { WishlistButton } from '@/components/wishlist-button'
import { ProductCard } from '@/components/product-card'
import { ProductReviews } from '@/components/product-reviews'
import { ProductJsonLd } from '@/components/product-jsonld'
import { StarRating } from '@/components/star-rating'
import { getProductBySlug, getRelatedProducts, getAllSlugs, getProductReviews } from '@/lib/api'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import { formatPrice } from '@/lib/i18n/dictionaries'
import { getTotalStock, isProductLowStock, isProductSoldOut } from '@/lib/inventory'
import { COLOR_FAMILIES, colorFamilyOf } from '@/lib/product-filters'

export async function generateStaticParams() {
  const slugs = await getAllSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata(props: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params
  const product = await getProductBySlug(slug)

  if (!product) {
    return { title: 'Product Not Found' }
  }

  // Trim to ~155 chars on a word boundary so the snippet isn't cut mid-word.
  const description =
    product.description.length > 155
      ? `${product.description.slice(0, 155).replace(/\s+\S*$/, '')}…`
      : product.description

  return {
    title: product.name,
    description,
    openGraph: {
      title: `${product.name} — NEVERTELL`,
      description,
      type: 'website',
      images: [{ url: product.image, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} — NEVERTELL`,
      description,
      images: [product.image],
    },
  }
}

export default async function ProductPage(props: PageProps<'/products/[slug]'>) {
  const { slug } = await props.params
  const product = await getProductBySlug(slug)

  if (!product) notFound()

  const related = await getRelatedProducts(product.category, product.id)
  const reviews = await getProductReviews(product.id)
  const reviewAverage =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0
  const { locale, t } = await getLocaleAndDictionary()
  const totalStock = getTotalStock(product)
  const soldOut = isProductSoldOut(product)
  const lowStock = isProductLowStock(product)
  const status = product.status ?? 'available'
  const isUnreleased = status === 'preorder' || status === 'coming-soon'

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10">
      <ProductJsonLd product={product} reviewAverage={reviewAverage} reviewCount={reviews.length} />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-8">
        <Link href="/" className="hover:text-foreground transition-colors">
          {t.product.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-foreground transition-colors">
          {t.product.productsCrumb}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/products?category=${product.category}`}
          className="hover:text-foreground transition-colors capitalize"
        >
          {product.category}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground">{product.name}</span>
      </nav>

      {/* Product detail — capped so the gallery doesn't dominate on wide
          screens (aspect-3/4 grows fast as the column widens) */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 md:grid-cols-2 lg:gap-16">
        {/* Images */}
        <ProductGallery images={product.images} name={product.name} />

        {/* Info */}
        <div className="flex flex-col">
          <div className="flex gap-2 mb-3">
            {status === 'preorder' && (
              <Badge className="bg-accent text-accent-foreground hover:bg-accent">
                {t.product.preorderBadge}
              </Badge>
            )}
            {status === 'coming-soon' && (
              <Badge variant="secondary">{t.product.comingSoonBadge}</Badge>
            )}
            {product.earlyAccess && (
              <Badge className="bg-foreground text-background hover:bg-foreground gap-1">
                <Lock className="h-3 w-3" />
                {t.product.earlyAccessBadge}
              </Badge>
            )}
            {product.isNew && !isUnreleased && <Badge>{t.product.new}</Badge>}
            {product.onSale && !isUnreleased && (
              <Badge variant="destructive">{t.product.sale}</Badge>
            )}
            {!isUnreleased &&
              (soldOut ? (
                <Badge variant="secondary">{t.product.soldOut}</Badge>
              ) : lowStock && totalStock !== null ? (
                <Badge variant="destructive">
                  {t.product.onlyXLeft.replace('{count}', String(totalStock))}
                </Badge>
              ) : null)}
          </div>

          <h1 className="text-3xl font-semibold">{product.name}</h1>
          <p className="text-muted-foreground capitalize mt-1">{product.subcategory}</p>

          {/* Rating summary — always shown so customers see it at a glance,
              with a clear empty state before the first review lands. */}
          <div className="mt-2 flex items-center gap-2 text-sm">
            <StarRating
              value={reviewAverage}
              size="sm"
              label={
                reviews.length > 0
                  ? t.reviews.averageLabel.replace('{rating}', reviewAverage.toFixed(1))
                  : t.reviews.noReviews
              }
            />
            {reviews.length > 0 ? (
              <a
                href="#reviews-heading"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <span className="font-medium text-foreground">{reviewAverage.toFixed(1)}</span>{' '}
                {(reviews.length === 1 ? t.reviews.countOne : t.reviews.countMany).replace(
                  '{count}',
                  String(reviews.length)
                )}
              </a>
            ) : (
              <span className="text-muted-foreground">{t.reviews.noReviews}</span>
            )}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <span className="text-2xl font-medium">{formatPrice(product.price, locale)}</span>
            {product.originalPrice && (
              <span className="text-lg text-muted-foreground line-through">
                {formatPrice(product.originalPrice, locale)}
              </span>
            )}
            {product.onSale && product.originalPrice && (
              <Badge variant="destructive" className="text-xs">
                -{Math.round((1 - product.price / product.originalPrice) * 100)}%
              </Badge>
            )}
          </div>

          <Separator className="my-6" />

          <p className="text-muted-foreground leading-relaxed">{product.description}</p>

          <div className="mt-6">
            <h3 className="text-sm font-medium mb-2">{t.product.availableColors}</h3>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => {
                const family = colorFamilyOf(color)
                const swatch = COLOR_FAMILIES.find((f) => f.id === family)?.swatch
                // Colors that don't map to a known family stay informational —
                // there's no catalogue filter to link to.
                if (!family) {
                  return (
                    <span
                      key={color}
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground border rounded-full px-3 py-1"
                    >
                      {color}
                    </span>
                  )
                }
                return (
                  <Link
                    key={color}
                    href={`/products?category=${product.category}&color=${family}`}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground border rounded-full px-3 py-1 transition-colors hover:border-foreground hover:text-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-3 rounded-full border border-foreground/20"
                      style={{ background: swatch }}
                    />
                    {color}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="mt-6">
            <EarlyAccessGate product={product} />
          </div>

          <div className="mt-4">
            <WishlistButton productId={product.id} variant="pill" />
          </div>

          <Separator className="my-6" />

          <div>
            <h3 className="text-sm font-medium mb-3">{t.product.productDetails}</h3>
            <ul className="space-y-2">
              {product.details.map((detail) => (
                <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground" />
                  {detail}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="mx-auto max-w-5xl">
        <ProductReviews productId={product.id} initialReviews={reviews} />
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-20">
          <h2 className="text-xl font-semibold mb-6">{t.product.youMayAlsoLike}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
