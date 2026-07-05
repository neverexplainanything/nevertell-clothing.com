'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog'
import { getProducts } from '@/lib/api'
import { useLocale } from '@/lib/i18n/client'
import type { Product } from '@/lib/products'

// Field-weighted scoring: a name hit beats a description hit, so a query like
// "blazer" surfaces the Wool Blazer product before a t-shirt that happens to
// mention blazers in its description.
function score(p: Product, q: string): number {
  const name = p.name.toLowerCase()
  if (name === q) return 100
  if (name.startsWith(q)) return 80
  if (name.includes(q)) return 60
  if (p.slug.toLowerCase().includes(q)) return 50
  if (p.category.toLowerCase().includes(q)) return 30
  if (p.subcategory.toLowerCase().includes(q)) return 25
  if (p.colors.some((c) => c.toLowerCase().includes(q))) return 20
  if (p.description.toLowerCase().includes(q)) return 10
  return 0
}

export function SearchDialog() {
  const { t, formatPrice } = useLocale()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<Product[] | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Lazy-load the catalogue the first time the dialog opens. Fetching the
  // full list and filtering on the client is fine while the catalogue is
  // small; revisit if it grows past a few hundred items.
  useEffect(() => {
    if (!open || products !== null) return
    let cancelled = false
    getProducts().then((rows) => {
      if (!cancelled) setProducts(rows)
    })
    return () => {
      cancelled = true
    }
  }, [open, products])

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      // Drop any stale query from the previous session and focus the input
      // once Base UI has finished the open transition.
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const results = useMemo(() => {
    if (!products) return null
    const q = query.trim().toLowerCase()
    if (!q) return []
    return products
      .map((p) => ({ p, s: score(p, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map((x) => x.p)
  }, [products, query])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label={t.nav.search} />}>
        <Search className="h-5 w-5" />
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-24 left-1/2 -translate-x-1/2 -translate-y-0 sm:max-w-xl p-0 gap-0 overflow-hidden"
      >
        <DialogTitle className="sr-only">{t.nav.search}</DialogTitle>
        <DialogDescription className="sr-only">{t.nav.searchHint}</DialogDescription>

        <div className="flex items-center gap-2 border-b px-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X />
            </Button>
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!products ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : query.trim() === '' ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              {t.nav.searchEmpty}
            </p>
          ) : !results || results.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              {t.nav.searchNoResults} “{query}”.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted transition-colors"
                  >
                    {p.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground capitalize">
                        {p.category}
                        {p.subcategory ? ` · ${p.subcategory}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm tabular-nums">{formatPrice(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
