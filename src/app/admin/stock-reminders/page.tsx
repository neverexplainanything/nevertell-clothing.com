'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, ChevronDown, ChevronRight, Check } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  adminListStockReminders,
  adminMarkRemindersNotified,
  type StockReminderGroup,
} from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'

function ReminderRow({ row, onNotified }: { row: StockReminderGroup; onNotified: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const { formatDate } = useLocale()

  async function markNotified() {
    if (!confirm(`Mark ${row.count} request(s) for ${row.productName} (${row.size}) as notified?`))
      return
    setBusy(true)
    try {
      await adminMarkRemindersNotified(row.ids)
      onNotified()
    } catch {
      setBusy(false)
    }
  }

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
        <td className="px-3 py-2.5 text-sm">
          <Badge variant="outline">{row.size}</Badge>
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums font-medium">{row.count}</td>
        <td className="px-3 py-2.5 text-xs text-muted-foreground hidden md:table-cell">
          {formatDate(row.earliest)}
        </td>
        <td className="px-3 py-2.5 text-right">
          <Button size="sm" variant="ghost" onClick={markNotified} disabled={busy}>
            <Check /> Mark notified
          </Button>
        </td>
      </tr>
      {open && (
        <tr className="border-t bg-muted/20">
          <td colSpan={5} className="px-3 py-3">
            <p className="text-xs text-muted-foreground mb-2">
              {row.count} {row.count === 1 ? 'person' : 'people'} waiting:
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

export default function StockRemindersPage() {
  const [rows, setRows] = useState<StockReminderGroup[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListStockReminders()
      .then((r) => {
        if (!cancelled) setRows(r)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load reminders')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const total = rows?.reduce((sum, r) => sum + r.count, 0) ?? 0

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Restock requests
          </h2>
          <p className="text-sm text-muted-foreground">
            {rows ? `${total} pending across ${rows.length} variants` : 'Loading…'}
          </p>
        </div>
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
            No one is waiting on a restock right now.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Product</th>
                <th className="text-left px-3 py-2 font-medium">Size</th>
                <th className="text-right px-3 py-2 font-medium">Waiting</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">
                  First request
                </th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <ReminderRow
                  key={`${row.productId}-${row.size}`}
                  row={row}
                  onNotified={() =>
                    setRows(
                      (prev) =>
                        prev?.filter(
                          (r) => !(r.productId === row.productId && r.size === row.size)
                        ) ?? null
                    )
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
