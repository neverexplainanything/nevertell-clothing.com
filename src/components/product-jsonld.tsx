import type { Product } from '@/lib/products'

type ProductJsonLdProps = {
  product: Product
  // Average rating and review count, computed by the product page. When
  // reviewCount is 0 the aggregateRating block is omitted entirely — schema.org
  // requires at least one review for a valid AggregateRating.
  reviewAverage: number
  reviewCount: number
}

// Renders a schema.org Product JSON-LD block for the product detail page so
// search engines can surface rich results (price, availability, ratings).
export function ProductJsonLd({ product, reviewAverage, reviewCount }: ProductJsonLdProps) {
  const availability =
    product.status === 'available' || product.status === undefined
      ? 'https://schema.org/InStock'
      : product.status === 'preorder'
        ? 'https://schema.org/PreOrder'
        : 'https://schema.org/PreOrder'

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.length > 0 ? product.images : [product.image],
    sku: product.id,
    category: product.category,
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'EUR',
      availability,
    },
  }

  if (reviewCount > 0) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(reviewAverage.toFixed(1)),
      reviewCount,
    }
  }

  // Escape `<` so a product field containing `</script>` can't break out of the
  // JSON-LD block and inject markup. JSON.stringify alone leaves `<` intact.
  const serialized = JSON.stringify(jsonLd).replace(/</g, '\\u003c')

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialized }} />
}
