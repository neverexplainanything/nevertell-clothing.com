'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Sparkles, ChevronDown, ChevronRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { adminListPresaves, type PresaveGroup } from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'

function statusLabel(status: string): {
  label: string
  variant: 'default' | 'secondary' | 'outline'
} {
  if (status === 'available') return { label: 'Available', variant: 'outline' }
  if (status === 'preorder') return { label: 'Pre-order', variant: 'default' }
  return { label: 'Coming soon', variant: 'secondary' }
}

function PresaveRow({ row }: { row: PresaveGroup }) {
  const [open, setOpen] = useState(false)
  const { formatDate } = useLocale()
  const status = statusLabel(row.productStatus)

  return (
    <>
      <tr className="border-t hover:bg-muted/30 transition-colors">
        <td className="px-3 py-2.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-left"
          >
            {open ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            <Link
              href={`/products/${row.productSlug}`}
              className="font-medium hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {row.productName}
            </Link>
          </button>
        </td>
        <td className="px-3 py-2.5">
          <Badge variant={status.variant}>{status.label}</Badge>
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums font-medium">{row.count}</td>
        <td className="px-3 py-2.5 text-xs text-muted-foreground hidden md:table-cell">
          {formatDate(row.earliest)}
        </td>
      </tr>
      {open && (
        <tr className="border-t bg-muted/20">
          <td colSpan={4} className="px-3 py-3">
            <p className="text-xs text-muted-foreground mb-2">
              {row.count} {row.count === 1 ? 'person' : 'people'} pre-saved this:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {row.emails.map((email, i) => (
                <a
                  key={`${email}-${i}`}
                  href={`mailto:${email}`}
                  className="text-xs font-mono px-2 py-0.5 rounded-md bg-background border hover:bg-muted transition-colors"
                >
                  {email}
                </a>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export default function PresavesPage() {
  const [rows, setRows] = useState<PresaveGroup[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListPresaves()
      .then((r) => {
        if (!cancelled) setRows(r)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load pre-saves')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const total = rows?.reduce((sum, r) => sum + r.count, 0) ?? 0

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Pre-saves
        </h2>
        <p className="text-sm text-muted-foreground">
          {rows
            ? `${total} pre-save${total === 1 ? '' : 's'} across ${rows.length} product${rows.length === 1 ? '' : 's'}`
            : 'Loading…'}
        </p>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!rows ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No pre-saves yet. They appear here once customers opt in to unreleased products.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Product</th>
                <th className="text-left px-3 py-2 font-medium">Status</th>
                <th className="text-right px-3 py-2 font-medium">Pre-saves</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">
                  First pre-save
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <PresaveRow key={row.productId} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
