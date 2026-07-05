import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ProductCard } from '@/components/product-card'
import { ProductFilters } from '@/components/product-filters'
import { Skeleton } from '@/components/ui/skeleton'
import { getProducts, getCategories, type StoreCategory } from '@/lib/api'
import { parseFilterParams, type ProductFilterState } from '@/lib/product-filters'
import { getLocaleAndDictionary } from '@/lib/i18n/server'
import type { Dictionary } from '@/lib/i18n/dictionaries'

export const metadata: Metadata = {
  title: 'Shop All',
  description:
    'Browse the full NEVERTELL catalogue — modern clothing and accessories for men and women, designed to let your style speak for itself.',
  openGraph: {
    title: 'Shop All — NEVERTELL',
    description:
      'Browse the full NEVERTELL catalogue — modern clothing and accessories for men and women.',
    type: 'website',
  },
}

async function ProductGrid({
  category,
  sort,
  filters,
  noneFound,
}: {
  category?: string
  sort?: string
  filters: ProductFilterState
  noneFound: string
}) {
  const items = await getProducts({ category, sort, filters })

  if (items.length === 0) {
    return <div className="py-20 text-center text-muted-foreground">{noneFound}</div>
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

function categoryTitle(
  category: string | undefined,
  t: Dictionary,
  categories: StoreCategory[]
): string {
  switch (category) {
    case undefined:
      return t.products.titleAll
    case 'women':
      return t.products.titleWomen
    case 'men':
      return t.products.titleMen
    case 'accessories':
      return t.products.titleAccessories
    default:
      return categories.find((c) => c.slug === category)?.name ?? t.products.titleAll
  }
}

function asString(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export default async function ProductsPage(props: PageProps<'/products'>) {
  const searchParams = await props.searchParams
  const category = asString(searchParams?.category)
  const sort = asString(searchParams?.sort)
  const filters = parseFilterParams({
    size: asString(searchParams?.size),
    color: asString(searchParams?.color),
    minPrice: asString(searchParams?.minPrice),
    maxPrice: asString(searchParams?.maxPrice),
    sale: asString(searchParams?.sale),
    new: asString(searchParams?.new),
  })
  const { t } = await getLocaleAndDictionary()
  const storeCategories = await getCategories()

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{categoryTitle(category, t, storeCategories)}</h1>
      </div>

      <Suspense fallback={null}>
        <ProductFilters
          currentCategory={category ?? 'all'}
          currentSort={sort ?? 'default'}
          filters={filters}
          storeCategories={storeCategories}
        />
      </Suspense>

      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductGrid
          category={category}
          sort={sort}
          filters={filters}
          noneFound={t.products.noneFound}
        />
      </Suspense>
    </div>
  )
}
