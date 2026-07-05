'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useMemo } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  COLOR_FAMILIES,
  SIZE_GROUPS,
  activeFilterCount,
  isColorFamilyId,
  type ProductFilterState,
} from '@/lib/product-filters'
import { cn } from '@/lib/utils'
import { useLocale } from '@/lib/i18n/client'

type SizeLabelKey = 'sizeApparel' | 'sizeWaist' | 'sizeOneSize'

const SIZE_GROUP_LABELS: Record<string, SizeLabelKey> = {
  apparel: 'sizeApparel',
  waist: 'sizeWaist',
  oneSize: 'sizeOneSize',
}

export function ProductFilterPanel({ filters }: { filters: ProductFilterState }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useLocale()
  const fp = t.products.filterPanel
  const count = activeFilterCount(filters)

  const pushParams = useCallback(
    (mutator: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString())
      mutator(params)
      const query = params.toString()
      router.push(query ? `/products?${query}` : '/products', { scroll: false })
    },
    [router, searchParams]
  )

  const toggleListParam = useCallback(
    (key: string, value: string, current: string[]) => {
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
      pushParams((p) => {
        if (next.length === 0) p.delete(key)
        else p.set(key, next.join(','))
      })
    },
    [pushParams]
  )

  const setBoolParam = useCallback(
    (key: string, on: boolean) => {
      pushParams((p) => {
        if (on) p.set(key, '1')
        else p.delete(key)
      })
    },
    [pushParams]
  )

  const setPriceParam = useCallback(
    (key: 'minPrice' | 'maxPrice', value: string) => {
      const trimmed = value.trim()
      const n = trimmed === '' ? null : Number.parseInt(trimmed, 10)
      pushParams((p) => {
        if (n === null || !Number.isFinite(n) || n <= 0) p.delete(key)
        else p.set(key, String(n))
      })
    },
    [pushParams]
  )

  const clearAll = useCallback(() => {
    pushParams((p) => {
      p.delete('size')
      p.delete('color')
      p.delete('minPrice')
      p.delete('maxPrice')
      p.delete('sale')
      p.delete('new')
    })
  }, [pushParams])

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="outline" size="sm" className="gap-2">
            <SlidersHorizontal />
            {fp.openFilters}
            {count > 0 && (
              <Badge variant="secondary" className="ml-1 tabular-nums">
                {count}
              </Badge>
            )}
          </Button>
        }
      />

      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{fp.title}</SheetTitle>
          <SheetDescription>{fp.description}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          <FilterSection title={fp.size}>
            <div className="space-y-4">
              {SIZE_GROUPS.map((group) => (
                <div key={group.id}>
                  <p className="text-xs text-muted-foreground mb-2">
                    {fp[SIZE_GROUP_LABELS[group.id]]}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {group.sizes.map((size) => {
                      const selected = filters.sizes.includes(size)
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => toggleListParam('size', size, filters.sizes)}
                          aria-pressed={selected}
                          className={cn(
                            'h-9 min-w-9 rounded-full border px-3 text-sm transition-colors',
                            selected
                              ? 'border-foreground bg-foreground text-background'
                              : 'border-border bg-background hover:border-foreground/40'
                          )}
                        >
                          {size}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </FilterSection>

          <Separator />

          <FilterSection title={fp.color}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {COLOR_FAMILIES.map((family) => {
                const selected = filters.colors.includes(family.id)
                const label = fp.colors[family.id]
                return (
                  <button
                    key={family.id}
                    type="button"
                    onClick={() => toggleListParam('color', family.id, filters.colors)}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition-colors',
                      selected ? 'border-foreground' : 'border-border hover:border-foreground/40'
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'h-6 w-6 shrink-0 rounded-full',
                        family.ring && 'ring-1 ring-inset ring-border'
                      )}
                      style={{ background: family.swatch }}
                    />
                    <span className="flex-1 truncate text-left">{label}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </FilterSection>

          <Separator />

          <FilterSection title={fp.price}>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-xs text-muted-foreground">{fp.priceMin}</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  defaultValue={filters.minPrice ?? ''}
                  placeholder={fp.pricePlaceholderMin}
                  onBlur={(e) => setPriceParam('minPrice', e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      ;(e.currentTarget as HTMLInputElement).blur()
                    }
                  }}
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-muted-foreground">{fp.priceMax}</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  defaultValue={filters.maxPrice ?? ''}
                  placeholder={fp.pricePlaceholderMax}
                  onBlur={(e) => setPriceParam('maxPrice', e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      ;(e.currentTarget as HTMLInputElement).blur()
                    }
                  }}
                />
              </label>
            </div>
          </FilterSection>

          <Separator />

          <FilterSection title={fp.other}>
            <div className="space-y-2">
              <ToggleRow
                label={fp.onSale}
                checked={filters.onSale}
                onChange={(on) => setBoolParam('sale', on)}
              />
              <ToggleRow
                label={fp.newArrivals}
                checked={filters.isNew}
                onChange={(on) => setBoolParam('new', on)}
              />
            </div>
          </FilterSection>
        </div>

        <SheetFooter className="flex-row gap-2 border-t">
          <Button variant="ghost" className="flex-1" onClick={clearAll} disabled={count === 0}>
            {fp.clearAll}
          </Button>
          <SheetClose render={<Button className="flex-1">{fp.apply}</Button>} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-5">
      <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        {title}
      </h3>
      {children}
    </section>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 hover:bg-muted/40">
      <span className="text-sm">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.currentTarget.checked)}
        className="h-4 w-4 cursor-pointer rounded border-border accent-foreground"
      />
    </label>
  )
}

type ActiveChip = {
  key: string
  label: string
  remove: (params: URLSearchParams) => void
}

export function ActiveFilterChips({ filters }: { filters: ProductFilterState }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t, formatPrice } = useLocale()
  const fp = t.products.filterPanel

  const chips = useMemo<ActiveChip[]>(() => {
    const result: ActiveChip[] = []

    for (const size of filters.sizes) {
      result.push({
        key: `size-${size}`,
        label: `${fp.size}: ${size}`,
        remove: (p) => {
          const next = filters.sizes.filter((s) => s !== size)
          if (next.length) p.set('size', next.join(','))
          else p.delete('size')
        },
      })
    }

    for (const color of filters.colors) {
      if (!isColorFamilyId(color)) continue
      result.push({
        key: `color-${color}`,
        label: `${fp.color}: ${fp.colors[color]}`,
        remove: (p) => {
          const next = filters.colors.filter((c) => c !== color)
          if (next.length) p.set('color', next.join(','))
          else p.delete('color')
        },
      })
    }

    if (filters.minPrice !== undefined) {
      result.push({
        key: 'minPrice',
        label: `${fp.priceMin}: ${formatPrice(filters.minPrice)}`,
        remove: (p) => p.delete('minPrice'),
      })
    }

    if (filters.maxPrice !== undefined) {
      result.push({
        key: 'maxPrice',
        label: `${fp.priceMax}: ${formatPrice(filters.maxPrice)}`,
        remove: (p) => p.delete('maxPrice'),
      })
    }

    if (filters.onSale) {
      result.push({
        key: 'sale',
        label: fp.onSale,
        remove: (p) => p.delete('sale'),
      })
    }

    if (filters.isNew) {
      result.push({
        key: 'new',
        label: fp.newArrivals,
        remove: (p) => p.delete('new'),
      })
    }

    return result
  }, [filters, fp, formatPrice])

  if (chips.length === 0) return null

  const removeChip = (chip: ActiveChip) => {
    const params = new URLSearchParams(searchParams.toString())
    chip.remove(params)
    const query = params.toString()
    router.push(query ? `/products?${query}` : '/products', { scroll: false })
  }

  const clearAll = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('size')
    params.delete('color')
    params.delete('minPrice')
    params.delete('maxPrice')
    params.delete('sale')
    params.delete('new')
    const query = params.toString()
    router.push(query ? `/products?${query}` : '/products', { scroll: false })
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2" aria-label={fp.activeFiltersLabel}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => removeChip(chip)}
          aria-label={`${fp.remove}: ${chip.label}`}
          className="inline-flex items-center gap-1.5 rounded-full border bg-background pl-3 pr-2 py-1 text-xs hover:bg-muted/60 transition-colors"
        >
          <span>{chip.label}</span>
          <span aria-hidden className="text-muted-foreground">
            ×
          </span>
        </button>
      ))}
      <button
        type="button"
        onClick={clearAll}
        className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
      >
        {fp.clearAll}
      </button>
    </div>
  )
}
