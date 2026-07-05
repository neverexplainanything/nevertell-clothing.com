'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, ChevronDown, ChevronRight, Save, Download } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { adminListOrders, adminUpdateOrder, type AdminOrder } from '@/lib/admin-api'
import type { OrderStatus, PaymentStatus } from '@/lib/api'
import { useLocale } from '@/lib/i18n/client'
import { buildCSV, downloadCSV } from '@/lib/csv'

const STATUSES: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

const STATUS_VARIANT: Record<OrderStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  pending: 'secondary',
  processing: 'default',
  shipped: 'default',
  delivered: 'outline',
  cancelled: 'destructive',
}

const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'paid', 'failed']

const PAYMENT_VARIANT: Record<PaymentStatus, 'default' | 'secondary' | 'destructive'> = {
  unpaid: 'secondary',
  paid: 'default',
  failed: 'destructive',
}

function formatAddress(a: AdminOrder['shippingAddress']): string {
  if (!a) return '—'
  return [a.line1, a.line2, a.city, a.state, a.postalCode, a.country].filter(Boolean).join(', ')
}

// Grand total the customer paid: goods after discount plus shipping. Prices
// are VAT-inclusive, so tax is already contained in the subtotal.
function orderGrandTotal(o: AdminOrder): number {
  return Math.max(0, o.subtotal - o.discountAmount) + o.shippingCost
}

function OrderDetails({
  order,
  onUpdated,
}: {
  order: AdminOrder
  onUpdated: (next: AdminOrder) => void
}) {
  const { formatPrice } = useLocale()
  const [tracking, setTracking] = useState(order.tracking)
  const [saving, setSaving] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const dirty = tracking !== order.tracking

  async function saveTracking() {
    setSaving(true)
    try {
      const next = await adminUpdateOrder(order.id, { tracking })
      onUpdated(next)
      setSavedFlash(true)
      setTimeout(() => setSavedFlash(false), 1500)
    } finally {
      setSaving(false)
    }
  }

  async function changePayment(paymentStatus: PaymentStatus) {
    const prev = order
    onUpdated({ ...order, paymentStatus })
    try {
      onUpdated(await adminUpdateOrder(order.id, { paymentStatus }))
    } catch {
      onUpdated(prev)
    }
  }

  const itemsTotal = order.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const trackingUrl = /^https?:\/\//.test(tracking) ? tracking : null

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto] p-4 bg-muted/20">
      <div className="space-y-4 min-w-0">
        <div>
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Line items</h3>
          <div className="rounded-lg border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {order.items.map((item, i) => (
                  <tr
                    key={`${item.productId}-${item.size}-${i}`}
                    className="border-b last:border-b-0"
                  >
                    <td className="px-3 py-2 w-12">
                      {item.productImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.productImage}
                          alt=""
                          className="h-10 w-10 rounded object-cover"
                        />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{item.productName}</div>
                      <div className="text-xs text-muted-foreground">
                        Size {item.size} · Qty {item.quantity}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
                <tr className="border-t bg-muted/30">
                  <td colSpan={2} className="px-3 py-1.5 text-xs text-muted-foreground">
                    Subtotal
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatPrice(itemsTotal)}</td>
                </tr>
                {order.discountAmount > 0 && (
                  <tr className="bg-muted/30">
                    <td colSpan={2} className="px-3 py-1.5 text-xs text-muted-foreground">
                      Discount{order.discountCode ? ` (${order.discountCode})` : ''}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      −{formatPrice(order.discountAmount)}
                    </td>
                  </tr>
                )}
                {order.shippingCost > 0 && (
                  <tr className="bg-muted/30">
                    <td colSpan={2} className="px-3 py-1.5 text-xs text-muted-foreground">
                      Shipping
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {formatPrice(order.shippingCost)}
                    </td>
                  </tr>
                )}
                <tr className="bg-muted/40 font-medium">
                  <td colSpan={2} className="px-3 py-1.5">
                    Total
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {formatPrice(orderGrandTotal(order))}
                  </td>
                </tr>
                {order.taxAmount > 0 && (
                  <tr className="bg-muted/30">
                    <td colSpan={2} className="px-3 py-1.5 text-xs text-muted-foreground">
                      incl. VAT
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                      {formatPrice(order.taxAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Tracking</h3>
          <div className="flex gap-2">
            <Input
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              placeholder="Tracking number or carrier URL"
            />
            <Button onClick={saveTracking} disabled={!dirty || saving} size="sm">
              <Save /> {saving ? 'Saving…' : savedFlash ? 'Saved' : 'Save'}
            </Button>
          </div>
          {trackingUrl && (
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline"
            >
              Open tracking link ↗
            </a>
          )}
        </div>
      </div>

      <div className="space-y-4 md:w-64 md:shrink-0">
        <div className="space-y-1">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Customer</h3>
          <p className="text-sm">{order.shippingName || '—'}</p>
          <a
            href={`mailto:${order.email}`}
            className="text-xs font-mono text-primary hover:underline"
          >
            {order.email}
          </a>
        </div>

        <div className="space-y-1">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Ship to</h3>
          <p className="text-sm text-muted-foreground whitespace-pre-line">
            {formatAddress(order.shippingAddress)}
          </p>
        </div>

        <div className="space-y-1">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Bill to</h3>
          {order.billingAddress ? (
            <>
              {order.billingName && order.billingName !== order.shippingName && (
                <p className="text-sm">{order.billingName}</p>
              )}
              <p className="text-sm text-muted-foreground whitespace-pre-line">
                {formatAddress(order.billingAddress)}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground italic">Same as shipping</p>
          )}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Payment</h3>
          <div className="flex items-center gap-2">
            <Badge variant={PAYMENT_VARIANT[order.paymentStatus]}>{order.paymentStatus}</Badge>
            <select
              value={order.paymentStatus}
              onChange={(e) => changePayment(e.target.value as PaymentStatus)}
              aria-label={`Change payment status for ${order.id}`}
              className="h-7 rounded-md border border-input bg-transparent px-2 text-xs dark:bg-input/30"
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {order.paymentMethod && (
            <p className="text-xs text-muted-foreground break-all">
              via {order.paymentMethod}
              {order.paymentRef ? ` · ${order.paymentRef}` : ''}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Order ID</h3>
          <p className="text-xs font-mono">{order.id}</p>
        </div>
      </div>
    </div>
  )
}

function OrderRow({
  order,
  onUpdated,
}: {
  order: AdminOrder
  onUpdated: (next: AdminOrder) => void
}) {
  const { formatPrice, formatDate } = useLocale()
  const [open, setOpen] = useState(false)
  const total = orderGrandTotal(order)
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)

  async function changeStatus(status: OrderStatus) {
    const prev = order
    onUpdated({ ...order, status })
    try {
      const next = await adminUpdateOrder(order.id, { status })
      onUpdated(next)
    } catch {
      onUpdated(prev)
    }
  }

  return (
    <>
      <tr
        className="border-t hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={() => setOpen((v) => !v)}
      >
        <td className="px-3 py-2.5 w-8">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </td>
        <td className="px-3 py-2.5">
          <div className="font-mono text-xs">{order.id.slice(-8).toUpperCase()}</div>
          <div className="text-xs text-muted-foreground">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </div>
        </td>
        <td className="px-3 py-2.5">
          <div>{order.shippingName || '—'}</div>
          <div className="text-xs text-muted-foreground">{order.email}</div>
        </td>
        <td className="px-3 py-2.5 hidden md:table-cell text-muted-foreground text-xs">
          {formatDate(order.created)}
        </td>
        <td className="px-3 py-2.5 text-right tabular-nums">{formatPrice(total)}</td>
        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-2">
            <Badge variant={STATUS_VARIANT[order.status]}>{order.status}</Badge>
            <select
              value={order.status}
              onChange={(e) => changeStatus(e.target.value as OrderStatus)}
              aria-label={`Change status for ${order.id}`}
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
      </tr>
      {open && (
        <tr className="border-t">
          <td colSpan={6} className="p-0">
            <OrderDetails order={order} onUpdated={onUpdated} />
          </td>
        </tr>
      )}
    </>
  )
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListOrders()
      .then((rows) => {
        if (!cancelled) setOrders(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load orders')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!orders) return null
    let rows = orders
    if (filter !== 'all') rows = rows.filter((o) => o.status === filter)
    const q = query.trim().toLowerCase()
    if (q) {
      rows = rows.filter(
        (o) =>
          o.email.toLowerCase().includes(q) ||
          o.id.toLowerCase().includes(q) ||
          o.shippingName.toLowerCase().includes(q)
      )
    }
    return rows
  }, [orders, query, filter])

  function applyUpdate(next: AdminOrder) {
    setOrders((prev) => (prev ? prev.map((o) => (o.id === next.id ? next : o)) : prev))
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Orders</h2>
          <p className="text-sm text-muted-foreground">
            {orders ? `${orders.length} total` : 'Loading…'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!filtered || filtered.length === 0}
          onClick={() => {
            if (!filtered) return
            const csv = buildCSV(filtered, [
              { header: 'id', get: (o) => o.id },
              { header: 'created', get: (o) => o.created },
              { header: 'status', get: (o) => o.status },
              { header: 'email', get: (o) => o.email },
              { header: 'name', get: (o) => o.shippingName },
              { header: 'items', get: (o) => o.items.reduce((s, i) => s + i.quantity, 0) },
              { header: 'subtotal', get: (o) => o.subtotal },
              { header: 'discount_code', get: (o) => o.discountCode },
              { header: 'discount_amount', get: (o) => o.discountAmount },
              { header: 'shipping_cost', get: (o) => o.shippingCost },
              { header: 'tax_amount', get: (o) => o.taxAmount },
              {
                header: 'total',
                get: (o) => orderGrandTotal(o),
              },
              { header: 'tracking', get: (o) => o.tracking },
              { header: 'payment_status', get: (o) => o.paymentStatus },
              { header: 'payment_method', get: (o) => o.paymentMethod },
              {
                header: 'shipping_address',
                get: (o) =>
                  [
                    o.shippingAddress?.line1,
                    o.shippingAddress?.line2,
                    o.shippingAddress?.city,
                    o.shippingAddress?.state,
                    o.shippingAddress?.postalCode,
                    o.shippingAddress?.country,
                  ]
                    .filter(Boolean)
                    .join(', '),
              },
              { header: 'billing_name', get: (o) => o.billingName || o.shippingName },
              {
                header: 'billing_address',
                get: (o) => {
                  const a = o.billingAddress ?? o.shippingAddress
                  if (!a) return ''
                  return [a.line1, a.line2, a.city, a.state, a.postalCode, a.country]
                    .filter(Boolean)
                    .join(', ')
                },
              },
              {
                header: 'billing_same_as_shipping',
                get: (o) => (o.billingAddress ? '' : 'yes'),
              },
            ])
            downloadCSV(`orders-${new Date().toISOString().slice(0, 10)}.csv`, csv)
          }}
        >
          <Download /> Export CSV
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by email, ID, name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as OrderStatus | 'all')}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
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
            No orders found.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="w-8" />
                <th className="text-left px-3 py-2 font-medium">Order</th>
                <th className="text-left px-3 py-2 font-medium">Customer</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Placed</th>
                <th className="text-right px-3 py-2 font-medium">Total</th>
                <th className="text-left px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <OrderRow key={o.id} order={o} onUpdated={applyUpdate} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
