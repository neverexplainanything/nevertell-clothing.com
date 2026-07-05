'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, AlertTriangle, Pencil, Download, Tag, Tags, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { adminListProducts, adminUpdateProduct, adminDeleteProduct } from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'
import { buildCSV, downloadCSV } from '@/lib/csv'
import type { Product } from '@/lib/products'

function totalStock(p: Product): number {
  if (!p.stockBySize) return 0
  return Object.values(p.stockBySize).reduce((sum, n) => sum + (n || 0), 0)
}

export default function AdminProductsPage() {
  const { formatPrice } = useLocale()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    adminListProducts()
      .then((rows) => {
        if (!cancelled) setProducts(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load products')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!products) return null
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    )
  }, [products, query])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (!filtered) return
    setSelected((prev) => {
      const allSelected = filtered.every((p) => prev.has(p.id))
      if (allSelected) return new Set()
      return new Set(filtered.map((p) => p.id))
    })
  }

  async function bulkSetOnSale(onSale: boolean) {
    if (!products) return
    const targets = products.filter((p) => selected.has(p.id) && p.onSale !== onSale)
    if (targets.length === 0) {
      setSelected(new Set())
      return
    }
    setBulkBusy(true)
    setError('')
    try {
      for (const p of targets) {
        await adminUpdateProduct(p.id, { ...p, onSale })
      }
      setProducts((prev) =>
        prev ? prev.map((p) => (selected.has(p.id) ? { ...p, onSale } : p)) : prev
      )
      setSelected(new Set())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk update failed')
    } finally {
      setBulkBusy(false)
    }
  }

  async function bulkDelete() {
    if (!products) return
    const ids = Array.from(selected)
    if (ids.length === 0) return
    if (
      !confirm(`Delete ${ids.length} product${ids.length === 1 ? '' : 's'}? This cannot be undone.`)
    )
      return
    setBulkBusy(true)
    setError('')
    try {
      for (const id of ids) {
        await adminDeleteProduct(id)
      }
      setProducts((prev) => (prev ? prev.filter((p) => !selected.has(p.id)) : prev))
      setSelected(new Set())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk delete failed')
    } finally {
      setBulkBusy(false)
    }
  }

  const allSelected = !!filtered && filtered.length > 0 && filtered.every((p) => selected.has(p.id))

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold">Products</h2>
          <p className="text-sm text-muted-foreground">
            {products ? `${products.length} total` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!filtered || filtered.length === 0}
            onClick={() => {
              if (!filtered) return
              const csv = buildCSV(filtered, [
                { header: 'id', get: (p) => p.id },
                { header: 'slug', get: (p) => p.slug },
                { header: 'name', get: (p) => p.name },
                { header: 'category', get: (p) => p.category },
                { header: 'subcategory', get: (p) => p.subcategory },
                { header: 'price', get: (p) => p.price },
                { header: 'original_price', get: (p) => p.originalPrice ?? '' },
                { header: 'stock_total', get: (p) => totalStock(p) },
                { header: 'sizes', get: (p) => p.sizes.join(';') },
                { header: 'colors', get: (p) => p.colors.join(';') },
                { header: 'featured', get: (p) => (p.featured ? 'yes' : '') },
                { header: 'is_new', get: (p) => (p.isNew ? 'yes' : '') },
                { header: 'on_sale', get: (p) => (p.onSale ? 'yes' : '') },
                { header: 'status', get: (p) => p.status ?? 'available' },
              ])
              downloadCSV(`products-${new Date().toISOString().slice(0, 10)}.csv`, csv)
            }}
          >
            <Download /> Export CSV
          </Button>
          <Button render={<Link href="/admin/products/new" />}>
            <Plus /> New product
          </Button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, slug, category…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {selected.size > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border bg-muted/40 px-3 py-2">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="flex-1" />
          <Button
            size="sm"
            variant="outline"
            disabled={bulkBusy}
            onClick={() => bulkSetOnSale(true)}
          >
            <Tag /> Mark on sale
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={bulkBusy}
            onClick={() => bulkSetOnSale(false)}
          >
            <Tags /> Remove from sale
          </Button>
          <Button size="sm" variant="outline" disabled={bulkBusy} onClick={bulkDelete}>
            <Trash2 /> Delete
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={bulkBusy}
            onClick={() => setSelected(new Set())}
          >
            Clear
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!filtered ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No products match.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 w-8">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all products"
                  />
                </th>
                <th className="text-left px-3 py-2 font-medium">Name</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Category</th>
                <th className="text-right px-3 py-2 font-medium">Price</th>
                <th className="text-right px-3 py-2 font-medium">Stock</th>
                <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">Flags</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const stock = totalStock(p)
                const low = stock > 0 && stock < 5
                const out = stock === 0
                return (
                  <tr key={p.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="px-3 py-2.5 w-8">
                      <input
                        type="checkbox"
                        checked={selected.has(p.id)}
                        onChange={() => toggle(p.id)}
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="font-medium hover:underline"
                      >
                        {p.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">/{p.slug}</div>
                    </td>
                    <td className="px-3 py-2.5 hidden md:table-cell capitalize text-muted-foreground">
                      {p.category}
                      {p.subcategory ? ` · ${p.subcategory}` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-right">{formatPrice(p.price)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span
                        className={
                          out ? 'text-destructive' : low ? 'text-amber-600 dark:text-amber-400' : ''
                        }
                      >
                        {(low || out) && <AlertTriangle className="inline h-3 w-3 mr-1 -mt-0.5" />}
                        {stock}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {p.featured && <Badge variant="secondary">Featured</Badge>}
                        {p.isNew && <Badge variant="secondary">New</Badge>}
                        {p.onSale && <Badge variant="secondary">Sale</Badge>}
                        {p.status === 'preorder' && <Badge>Preorder</Badge>}
                        {p.status === 'coming-soon' && <Badge>Coming soon</Badge>}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        render={<Link href={`/admin/products/${p.id}`} />}
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil />
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
