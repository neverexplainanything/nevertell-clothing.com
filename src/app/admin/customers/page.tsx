'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Search, Users, ShieldCheck, Sparkles, Download, Send, X } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  adminListCustomers,
  adminSetUserAdmin,
  adminSetUserEarlyAccess,
  adminBroadcastToUsers,
  type Customer,
} from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'
import { buildCSV, downloadCSV } from '@/lib/csv'

function CustomerRow({
  customer,
  selected,
  onSelectChange,
  onChanged,
}: {
  customer: Customer
  selected: boolean
  onSelectChange: (id: string, selected: boolean) => void
  onChanged: (next: Customer) => void
}) {
  const { formatPrice, formatDate } = useLocale()
  const [busy, setBusy] = useState(false)

  async function toggleAdmin() {
    const next = !customer.isAdmin
    if (
      !next &&
      !confirm(`Revoke admin access for ${customer.email}? They will lose the admin console.`)
    ) {
      return
    }
    setBusy(true)
    try {
      await adminSetUserAdmin(customer.id, next)
      onChanged({ ...customer, isAdmin: next })
    } catch {
      // leave the toggle as-is on failure
    } finally {
      setBusy(false)
    }
  }

  async function toggleEarlyAccess() {
    const next = !customer.earlyAccessApproved
    setBusy(true)
    try {
      await adminSetUserEarlyAccess(customer.id, next)
      onChanged({ ...customer, earlyAccessApproved: next })
    } catch {
      // leave the toggle as-is on failure
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr className="border-t hover:bg-muted/30 transition-colors">
      <td className="px-3 py-2.5 align-middle">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelectChange(customer.id, e.target.checked)}
          aria-label={`Select ${customer.email}`}
          className="h-4 w-4 cursor-pointer accent-foreground"
        />
      </td>
      <td className="px-3 py-2.5">
        <div className="font-medium">{customer.name || '—'}</div>
        <a
          href={`mailto:${customer.email}`}
          className="text-xs font-mono text-primary hover:underline"
        >
          {customer.email}
        </a>
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">{customer.orderCount}</td>
      <td className="px-3 py-2.5 text-right tabular-nums">{formatPrice(customer.totalSpent)}</td>
      <td className="px-3 py-2.5 text-xs text-muted-foreground hidden md:table-cell">
        {customer.lastOrderAt ? formatDate(customer.lastOrderAt) : '—'}
      </td>
      <td className="px-3 py-2.5 hidden lg:table-cell">
        <div className="flex flex-wrap gap-1">
          {customer.isAdmin && <Badge variant="secondary">Admin</Badge>}
          {customer.earlyAccessApproved && <Badge variant="outline">Early access</Badge>}
          {customer.verified ? (
            <Badge variant="outline">Verified</Badge>
          ) : (
            <Badge variant="destructive">Unverified</Badge>
          )}
        </div>
      </td>
      <td className="px-3 py-2.5 text-right">
        <div className="flex justify-end gap-1">
          <Button
            size="sm"
            variant={customer.earlyAccessApproved ? 'outline' : 'ghost'}
            onClick={toggleEarlyAccess}
            disabled={busy}
            title={customer.earlyAccessApproved ? 'Revoke early access' : 'Grant early access'}
          >
            <Sparkles />
            {customer.earlyAccessApproved ? 'Revoke early' : 'Grant early'}
          </Button>
          <Button
            size="sm"
            variant={customer.isAdmin ? 'outline' : 'ghost'}
            onClick={toggleAdmin}
            disabled={busy}
          >
            <ShieldCheck />
            {customer.isAdmin ? 'Revoke admin' : 'Make admin'}
          </Button>
        </div>
      </td>
    </tr>
  )
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[] | null>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [composing, setComposing] = useState(false)
  const [messageTitle, setMessageTitle] = useState('')
  const [messageBody, setMessageBody] = useState('')
  const [sendBusy, setSendBusy] = useState(false)
  const [sendError, setSendError] = useState('')
  const [sendResult, setSendResult] = useState<number | null>(null)
  const [error, setError] = useState('')

  function toggleSelected(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault()
    setSendError('')
    setSendResult(null)
    if (selected.size === 0) {
      setSendError('Select at least one customer first.')
      return
    }
    if (!messageTitle.trim()) {
      setSendError('A title is required.')
      return
    }
    if (
      !confirm(
        `Send this announcement to ${selected.size} customer${
          selected.size === 1 ? '' : 's'
        }? This cannot be undone.`
      )
    ) {
      return
    }
    setSendBusy(true)
    try {
      const sent = await adminBroadcastToUsers(
        [...selected],
        messageTitle.trim(),
        messageBody.trim()
      )
      setSendResult(sent)
      setMessageTitle('')
      setMessageBody('')
      setSelected(new Set())
      setComposing(false)
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send message')
    } finally {
      setSendBusy(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    adminListCustomers()
      .then((rows) => {
        if (!cancelled) setCustomers(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load customers')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!customers) return null
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) => c.email.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    )
  }, [customers, query])

  function applyChange(next: Customer) {
    setCustomers((prev) => (prev ? prev.map((c) => (c.id === next.id ? next : c)) : prev))
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5" />
            Customers
          </h2>
          <p className="text-sm text-muted-foreground">
            {customers ? `${customers.length} registered` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => setComposing(true)}
          >
            <Send /> Message ({selected.size})
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!customers || customers.length === 0}
            onClick={() => {
              if (!customers) return
              const csv = buildCSV(customers, [
                { header: 'id', get: (c) => c.id },
                { header: 'email', get: (c) => c.email },
                { header: 'name', get: (c) => c.name },
                { header: 'is_admin', get: (c) => (c.isAdmin ? 'yes' : '') },
                { header: 'verified', get: (c) => (c.verified ? 'yes' : '') },
                { header: 'early_access', get: (c) => (c.earlyAccessApproved ? 'yes' : '') },
                { header: 'order_count', get: (c) => c.orderCount },
                { header: 'total_spent', get: (c) => c.totalSpent },
                { header: 'last_order_at', get: (c) => c.lastOrderAt },
                { header: 'created', get: (c) => c.created },
              ])
              downloadCSV(`customers-${new Date().toISOString().slice(0, 10)}.csv`, csv)
            }}
          >
            <Download /> Export CSV
          </Button>
        </div>
      </div>

      {composing && (
        <Card className="mb-4">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">
              Message {selected.size} customer{selected.size === 1 ? '' : 's'}
            </CardTitle>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setComposing(false)}
              aria-label="Close"
            >
              <X />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={sendMessage} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs text-muted-foreground">Title</span>
                <Input
                  value={messageTitle}
                  onChange={(e) => setMessageTitle(e.target.value)}
                  maxLength={120}
                  placeholder="Your early-access invite is here"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted-foreground">Message (optional)</span>
                <textarea
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  maxLength={400}
                  rows={3}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm dark:bg-input/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              {sendError && <p className="text-sm text-destructive">{sendError}</p>}
              <div className="flex justify-end">
                <Button type="submit" disabled={sendBusy}>
                  <Send /> {sendBusy ? 'Sending…' : 'Send'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {sendResult !== null && (
        <p className="mb-4 text-sm text-emerald-600 dark:text-emerald-400">
          Announcement delivered to {sendResult} customer{sendResult === 1 ? '' : 's'}.
        </p>
      )}

      <div className="relative mb-4">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by email or name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8"
        />
      </div>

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
            No customers found.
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
                    aria-label="Select all"
                    checked={filtered.length > 0 && filtered.every((c) => selected.has(c.id))}
                    onChange={(e) => {
                      const on = e.target.checked
                      setSelected((prev) => {
                        const next = new Set(prev)
                        for (const c of filtered) {
                          if (on) next.add(c.id)
                          else next.delete(c.id)
                        }
                        return next
                      })
                    }}
                    className="h-4 w-4 cursor-pointer accent-foreground"
                  />
                </th>
                <th className="text-left px-3 py-2 font-medium">Customer</th>
                <th className="text-right px-3 py-2 font-medium">Orders</th>
                <th className="text-right px-3 py-2 font-medium">Spent</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Last order</th>
                <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <CustomerRow
                  key={c.id}
                  customer={c}
                  selected={selected.has(c.id)}
                  onSelectChange={toggleSelected}
                  onChanged={applyChange}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
