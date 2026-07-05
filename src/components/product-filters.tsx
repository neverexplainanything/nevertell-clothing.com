'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ActiveFilterChips, ProductFilterPanel } from '@/components/product-filter-panel'
import { useLocale } from '@/lib/i18n/client'
import type { ProductFilterState } from '@/lib/product-filters'
import type { StoreCategory } from '@/lib/api'

export function ProductFilters({
  currentCategory,
  currentSort,
  filters,
  storeCategories,
}: {
  currentCategory: string
  currentSort: string
  filters: ProductFilterState
  storeCategories: StoreCategory[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useLocale()

  // Known slugs keep their localised label; admin-added categories show the
  // name set in Admin → Categories.
  const knownLabels: Record<string, string> = {
    men: t.products.filters.men,
    women: t.products.filters.women,
    accessories: t.products.filters.accessories,
  }
  const dynamicTabs =
    storeCategories.length > 0
      ? storeCategories.map((c) => ({
          value: c.slug,
          label: knownLabels[c.slug] ?? c.name,
        }))
      : [
          { value: 'men', label: t.products.filters.men },
          { value: 'women', label: t.products.filters.women },
          { value: 'accessories', label: t.products.filters.accessories },
        ]
  const categories = [{ value: 'all', label: t.products.filters.all }, ...dynamicTabs]

  const sortOptions = [
    { value: 'default', label: t.products.sort.featured },
    { value: 'best-selling', label: t.products.sort.bestSelling },
    { value: 'new', label: t.products.sort.newest },
    { value: 'price-asc', label: t.products.sort.priceAsc },
    { value: 'price-desc', label: t.products.sort.priceDesc },
    { value: 'name-asc', label: t.products.sort.nameAsc },
  ]

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'all' || value === 'default') {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      router.push(`/products?${params.toString()}`)
    },
    [router, searchParams]
  )

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={currentCategory || 'all'}
          onValueChange={(val) => updateParam('category', val)}
        >
          <TabsList>
            {categories.map((cat) => (
              <TabsTrigger key={cat.value} value={cat.value}>
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <ProductFilterPanel filters={filters} />

          <Select
            value={currentSort || 'default'}
            onValueChange={(val) => val !== null && updateParam('sort', val)}
          >
            <SelectTrigger className="w-44 sm:w-48">
              {/* Base UI's Select.Value renders the raw `value` by default
                  ("default", "new"). Map back to the human label so the
                  trigger matches the dropdown entries. */}
              <SelectValue placeholder={t.products.sortBy}>
                {(value) => sortOptions.find((o) => o.value === value)?.label ?? t.products.sortBy}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ActiveFilterChips filters={filters} />
    </>
  )
}
