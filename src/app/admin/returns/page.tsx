'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, Save, Trash2, Undo2, Download } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  adminListRefunds,
  adminListOrders,
  adminCreateRefund,
  adminUpdateRefund,
  adminDeleteRefund,
  adminListReturnRequests,
  adminUpdateReturnRequest,
  type AdminRefund,
  type AdminOrder,
  type AdminReturnRequest,
  type RefundStatus,
  type RefundInput,
} from '@/lib/admin-api'
import type { ReturnRequestStatus } from '@/lib/api'
import { useLocale } from '@/lib/i18n/client'
import { buildCSV, downloadCSV } from '@/lib/csv'

const STATUSES: RefundStatus[] = ['pending', 'completed', 'rejected']

const STATUS_VARIANT: Record<RefundStatus, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  completed: 'default',
  rejected: 'destructive',
}

const RETURN_STATUSES: ReturnRequestStatus[] = ['requested', 'approved', 'rejected']

const RETURN_VARIANT: Record<ReturnRequestStatus, 'secondary' | 'default' | 'destructive'> = {
  requested: 'secondary',
  approved: 'default',
  rejected: 'destructive',
}

function ReturnRequestRow({
  request,
  onChanged,
}: {
  request: AdminReturnRequest
  onChanged: (next: AdminReturnRequest) => void
}) {
  const { formatDate } = useLocale()
  const [busy, setBusy] = useState(false)

  async function changeStatus(status: ReturnRequestStatus) {
    setBusy(true)
    try {
      onChanged(await adminUpdateReturnRequest(request.id, status))
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr className="border-t hover:bg-muted/30 transition-colors align-top">
      <td className="px-3 py-2.5">
        <div className="font-mono text-xs">{request.orderRef}</div>
        <div className="text-xs text-muted-foreground">{request.orderEmail || '—'}</div>
      </td>
      <td className="px-3 py-2.5 text-sm text-muted-foreground max-w-md">{request.reason}</td>
      <td className="px-3 py-2.5 text-xs text-muted-foreground hidden lg:table-cell">
        {formatDate(request.created)}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Badge variant={RETURN_VARIANT[request.status]}>{request.status}</Badge>
          <select
            value={request.status}
            onChange={(e) => changeStatus(e.target.value as ReturnRequestStatus)}
            disabled={busy}
            aria-label={`Change status for return request on ${request.orderRef}`}
            className="h-7 rounded-md border border-input bg-transparent px-2 text-xs dark:bg-input/30"
          >
            {RETURN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </td>
    </tr>
  )
}

function orderTotal(o: AdminOrder): number {
  // Prices are VAT-inclusive — tax is already contained in the subtotal.
  return Math.max(0, o.subtotal - o.discountAmount) + o.shippingCost
}

function RefundRow({
  refund,
  onChanged,
  onDeleted,
}: {
  refund: AdminRefund
  onChanged: (next: AdminRefund) => void
  onDeleted: () => void
}) {
  const { formatPrice, formatDate } = useLocale()
  const [busy, setBusy] = useState(false)

  async function changeStatus(status: RefundStatus) {
    setBusy(true)
    try {
      const next = await adminUpdateRefund(refund.id, {
        order: refund.order,
        amount: refund.amount,
        reason: refund.reason,
        status,
      })
      onChanged(next)
    } finally {
      setBusy(false)
    }
  }

  async function destroy() {
    if (!confirm(`Delete this refund record for order ${refund.orderRef}?`)) return
    setBusy(true)
    try {
      await adminDeleteRefund(refund.id)
      onDeleted()
    } catch {
      setBusy(false)
    }
  }

  return (
    <tr className="border-t hover:bg-muted/30 transition-colors">
      <td className="px-3 py-2.5">
        <div className="font-mono text-xs">{refund.orderRef}</div>
        <div className="text-xs text-muted-foreground">{refund.orderEmail || '—'}</div>
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">{formatPrice(refund.amount)}</td>
      <td className="px-3 py-2.5 text-sm text-muted-foreground hidden md:table-cell">
        {refund.reason || '—'}
      </td>
      <td className="px-3 py-2.5 text-xs text-muted-foreground hidden lg:table-cell">
        {formatDate(refund.created)}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Badge variant={STATUS_VARIANT[refund.status]}>{refund.status}</Badge>
          <select
            value={refund.status}
            onChange={(e) => changeStatus(e.target.value as RefundStatus)}
            disabled={busy}
            aria-label={`Change status for refund on ${refund.orderRef}`}
            className="h-7 rounded-md border border-input bg-transparent px-2 text-xs dark:bg-input/30"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </td>
      <td className="px-3 py-2.5 text-right">
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={destroy}
          disabled={busy}
          aria-label="Delete refund"
        >
          <Trash2 />
        </Button>
      </td>
    </tr>
  )
}

export default function AdminReturnsPage() {
  const { formatPrice } = useLocale()
  const [refunds, setRefunds] = useState<AdminRefund[] | null>(null)
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [returnRequests, setReturnRequests] = useState<AdminReturnRequest[]>([])
  const [error, setError] = useState('')

  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<RefundInput>({
    order: '',
    amount: 0,
    reason: '',
    status: 'pending',
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([adminListRefunds(), adminListOrders(), adminListReturnRequests()])
      .then(([refundRows, orderRows, returnRows]) => {
        if (cancelled) return
        setRefunds(refundRows)
        setOrders(orderRows)
        setReturnRequests(returnRows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load refunds')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const ordersById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!draft.order) {
      setError('Pick an order to refund')
      return
    }
    if (!(draft.amount > 0)) {
      setError('Refund amount must be greater than 0')
      return
    }
    setBusy(true)
    try {
      const created = await adminCreateRefund(draft)
      setRefunds((prev) => (prev ? [created, ...prev] : [created]))
      setDraft({ order: '', amount: 0, reason: '', status: 'pending' })
      setCreating(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create refund')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Undo2 className="h-5 w-5" />
            Returns &amp; refunds
          </h2>
          <p className="text-sm text-muted-foreground">
            {refunds ? `${refunds.length} total` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!refunds || refunds.length === 0}
            onClick={() => {
              if (!refunds) return
              const csv = buildCSV(refunds, [
                { header: 'id', get: (r) => r.id },
                { header: 'order', get: (r) => r.order },
                { header: 'order_ref', get: (r) => r.orderRef },
                { header: 'order_email', get: (r) => r.orderEmail },
                { header: 'amount', get: (r) => r.amount },
                { header: 'reason', get: (r) => r.reason },
                { header: 'status', get: (r) => r.status },
                { header: 'created', get: (r) => r.created },
              ])
              downloadCSV(`refunds-${new Date().toISOString().slice(0, 10)}.csv`, csv)
            }}
          >
            <Download /> Export CSV
          </Button>
          {!creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus /> New refund
            </Button>
          )}
        </div>
      </div>

      {returnRequests.length > 0 && (
        <div className="mb-8">
          <h3 className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Customer return requests
          </h3>
          <div className="rounded-xl border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Order</th>
                  <th className="text-left px-3 py-2 font-medium">Reason</th>
                  <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">
                    Requested
                  </th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {returnRequests.map((r) => (
                  <ReturnRequestRow
                    key={r.id}
                    request={r}
                    onChanged={(next) =>
                      setReturnRequests((prev) => prev.map((x) => (x.id === next.id ? next : x)))
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {creating && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="text-base">Record a refund</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={create} className="grid gap-3 md:grid-cols-4">
              <label className="space-y-1 md:col-span-2">
                <span className="text-xs text-muted-foreground">Order</span>
                <select
                  value={draft.order}
                  onChange={(e) => {
                    const order = ordersById.get(e.target.value)
                    setDraft((d) => ({
                      ...d,
                      order: e.target.value,
                      // Pre-fill with the order total as a sensible default.
                      amount: order ? orderTotal(order) : d.amount,
                    }))
                  }}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
                >
                  <option value="">Select an order…</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id.slice(-8).toUpperCase()} · {o.email} · {formatPrice(orderTotal(o))}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Amount</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.amount}
                  onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Status</span>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as RefundStatus })}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 md:col-span-4">
                <span className="text-xs text-muted-foreground">Reason (optional)</span>
                <Input
                  value={draft.reason}
                  onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
                  maxLength={500}
                  placeholder="e.g. Returned — wrong size"
                />
              </label>
              <div className="md:col-span-4 flex justify-end gap-2 mt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setCreating(false)
                    setDraft({ order: '', amount: 0, reason: '', status: 'pending' })
                    setError('')
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  <Save /> {busy ? 'Saving…' : 'Record refund'}
                </Button>
              </div>
              {error && <p className="md:col-span-4 text-sm text-destructive">{error}</p>}
            </form>
          </CardContent>
        </Card>
      )}

      {error && !creating && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!refunds ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : refunds.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No refunds recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Order</th>
                <th className="text-right px-3 py-2 font-medium">Amount</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Reason</th>
                <th className="text-left px-3 py-2 font-medium hidden lg:table-cell">Recorded</th>
                <th className="text-left px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {refunds.map((r) => (
                <RefundRow
                  key={r.id}
                  refund={r}
                  onChanged={(next) =>
                    setRefunds((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
                  }
                  onDeleted={() => setRefunds((prev) => prev?.filter((x) => x.id !== r.id) ?? null)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
