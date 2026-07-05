'use client'

import { useEffect, useMemo, useState } from 'react'
import { ScrollText, Search } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { adminListAuditLog, type AuditEntry } from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'

const ACTION_VARIANT: Record<AuditEntry['action'], 'default' | 'secondary' | 'destructive'> = {
  create: 'default',
  update: 'secondary',
  delete: 'destructive',
}

export default function AuditLogPage() {
  const { formatDate } = useLocale()
  const [entries, setEntries] = useState<AuditEntry[] | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListAuditLog()
      .then((rows) => {
        if (!cancelled) setEntries(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load audit log')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!entries) return null
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(
      (e) =>
        e.summary.toLowerCase().includes(q) ||
        e.userEmail.toLowerCase().includes(q) ||
        e.target.toLowerCase().includes(q)
    )
  }, [entries, query])

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ScrollText className="h-5 w-5" />
          Audit log
        </h2>
        <p className="text-sm text-muted-foreground">
          {entries
            ? `${entries.length} most recent change${entries.length === 1 ? '' : 's'}`
            : 'Loading…'}
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by summary, admin, or collection…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!filtered ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No audit entries found.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Action</th>
                <th className="text-left px-3 py-2 font-medium">Change</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Admin</th>
                <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">When</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-t hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2.5">
                    <Badge variant={ACTION_VARIANT[e.action]}>{e.action}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div>{e.summary}</div>
                    <div className="text-xs text-muted-foreground font-mono">{e.target}</div>
                  </td>
                  <td className="px-3 py-2.5 hidden md:table-cell text-xs text-muted-foreground">
                    {e.userEmail || '—'}
                  </td>
                  <td className="px-3 py-2.5 hidden lg:table-cell text-xs text-muted-foreground">
                    {formatDate(e.created)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
