'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  DollarSign,
  ShoppingBag,
  Package,
  AlertTriangle,
  Ticket,
  TrendingUp,
  Clock,
  Heart,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  adminListOrders,
  adminListProducts,
  adminListDiscountCodes,
  adminListWishlistInsights,
} from '@/lib/admin-api'
import type { Order, OrderStatus } from '@/lib/api'
import type { Product } from '@/lib/products'
import type { AdminDiscountCode, AdminOrder, WishlistInsight } from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'
import { LineChart, BarChart, type TimeSeriesPoint } from './charts'

type Stats = {
  orders: AdminOrder[]
  products: Product[]
  codes: AdminDiscountCode[]
  wishlist: WishlistInsight[]
}

const RANGE_OPTIONS = [7, 30, 90] as const

function dayKey(iso: string): string {
  return iso.slice(0, 10)
}

function lastNDays(n: number): string[] {
  const out: string[] = []
  const now = new Date()
  now.setUTCHours(0, 0, 0, 0)
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setUTCDate(now.getUTCDate() - i)
    out.push(d.toISOString().slice(0, 10))
  }
  return out
}

function bucketByDay(
  orders: Order[],
  days: number,
  reducer: (orders: Order[]) => number
): TimeSeriesPoint[] {
  const buckets = new Map<string, Order[]>()
  for (const day of lastNDays(days)) buckets.set(day, [])
  for (const o of orders) {
    const key = dayKey(o.created)
    const list = buckets.get(key)
    if (list) list.push(o)
  }
  return Array.from(buckets.entries()).map(([date, list]) => ({
    date,
    value: reducer(list),
  }))
}

function orderTotal(o: Order): number {
  // Prices are VAT-inclusive — tax is already contained in the subtotal.
  return Math.max(0, o.subtotal - o.discountAmount) + o.shippingCost
}

function within(d: string, days: number): boolean {
  const t = new Date(d).getTime()
  return Number.isFinite(t) && t >= Date.now() - days * 86400000
}

function totalStockOf(p: Product): number {
  if (!p.stockBySize) return 0
  return Object.values(p.stockBySize).reduce((sum, n) => sum + (n || 0), 0)
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof DollarSign
  label: string
  value: string
  hint?: string
}) {
  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="text-2xl font-semibold mt-1 tabular-nums">{value}</p>
            {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
          </div>
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>
  )
}

const STATUS_VARIANT: Record<OrderStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  pending: 'secondary',
  processing: 'default',
  shipped: 'default',
  delivered: 'outline',
  cancelled: 'destructive',
}

export default function AdminDashboard() {
  const { formatPrice } = useLocale()
  const [data, setData] = useState<Stats | null>(null)
  const [error, setError] = useState('')
  const [rangeDays, setRangeDays] = useState<number>(30)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      adminListOrders(),
      adminListProducts(),
      adminListDiscountCodes(),
      adminListWishlistInsights(),
    ])
      .then(([orders, products, codes, wishlist]) => {
        if (!cancelled) setData({ orders, products, codes, wishlist })
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load stats')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const computed = useMemo(() => {
    if (!data) return null
    const { orders, products, codes, wishlist } = data
    const nonCancelled = orders.filter((o) => o.status !== 'cancelled')

    const revenueAllTime = nonCancelled.reduce((sum, o) => sum + orderTotal(o), 0)
    const revenueRange = nonCancelled
      .filter((o) => within(o.created, rangeDays))
      .reduce((sum, o) => sum + orderTotal(o), 0)
    const ordersRange = orders.filter((o) => within(o.created, rangeDays)).length
    const aov = nonCancelled.length > 0 ? revenueAllTime / nonCancelled.length : 0
    const pendingCount = orders.filter((o) => o.status === 'pending').length

    // Status breakdown
    const statusBreakdown = new Map<OrderStatus, number>()
    for (const o of orders) statusBreakdown.set(o.status, (statusBreakdown.get(o.status) ?? 0) + 1)

    // Top products by units sold
    const unitsByProduct = new Map<string, { name: string; units: number; revenue: number }>()
    for (const o of nonCancelled) {
      for (const item of o.items) {
        const prev = unitsByProduct.get(item.productId) ?? {
          name: item.productName,
          units: 0,
          revenue: 0,
        }
        prev.units += item.quantity
        prev.revenue += item.quantity * item.price
        unitsByProduct.set(item.productId, prev)
      }
    }
    const topProducts = Array.from(unitsByProduct.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 5)

    // Low stock
    const lowStock = products
      .map((p) => ({ p, total: totalStockOf(p) }))
      .filter((x) => x.total < 5)
      .sort((a, b) => a.total - b.total)
      .slice(0, 8)

    // Discount code usage
    const codeUsage = new Map<string, { uses: number; saved: number }>()
    for (const o of nonCancelled) {
      if (!o.discountCode) continue
      const prev = codeUsage.get(o.discountCode) ?? { uses: 0, saved: 0 }
      prev.uses += 1
      prev.saved += o.discountAmount
      codeUsage.set(o.discountCode, prev)
    }
    const topCodes = Array.from(codeUsage.entries())
      .map(([code, v]) => ({ code, ...v }))
      .sort((a, b) => b.uses - a.uses)
      .slice(0, 5)

    const recentOrders = orders.slice(0, 5)
    const topWishlist = wishlist.slice(0, 6)

    const revenueSeries = bucketByDay(nonCancelled, rangeDays, (rows) =>
      rows.reduce((sum, o) => sum + orderTotal(o), 0)
    )
    const ordersSeries = bucketByDay(orders, rangeDays, (rows) => rows.length)

    return {
      revenueAllTime,
      revenueRange,
      ordersRange,
      aov,
      pendingCount,
      statusBreakdown,
      topProducts,
      lowStock,
      topCodes,
      topWishlist,
      recentOrders,
      revenueSeries,
      ordersSeries,
      productCount: products.length,
      activeCodeCount: codes.filter(
        (c) => c.active && (!c.expiresAt || new Date(c.expiresAt) > new Date())
      ).length,
    }
  }, [data, rangeDays])

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>
  }

  if (!data || !computed) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold mb-1">Overview</h2>
          <p className="text-sm text-muted-foreground">
            Live numbers across orders, catalogue and promotions.
          </p>
        </div>
        <select
          value={rangeDays}
          onChange={(e) => setRangeDays(Number(e.target.value))}
          aria-label="Time range"
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
        >
          {RANGE_OPTIONS.map((d) => (
            <option key={d} value={d}>
              Last {d} days
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          icon={DollarSign}
          label={`Revenue (${rangeDays}d)`}
          value={formatPrice(computed.revenueRange)}
          hint={`${formatPrice(computed.revenueAllTime)} lifetime`}
        />
        <Metric
          icon={ShoppingBag}
          label={`Orders (${rangeDays}d)`}
          value={String(computed.ordersRange)}
          hint={`${computed.pendingCount} pending`}
        />
        <Metric
          icon={TrendingUp}
          label="Average order value"
          value={formatPrice(computed.aov)}
          hint="across all non-cancelled orders"
        />
        <Metric
          icon={Package}
          label="Catalogue"
          value={String(computed.productCount)}
          hint={`${computed.activeCodeCount} active codes`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue (last {rangeDays} days)</CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart data={computed.revenueSeries} format={(v) => formatPrice(v)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders per day (last {rangeDays} days)</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart data={computed.ordersSeries} format={(v) => String(v)} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Top products</CardTitle>
            <Link
              href="/admin/products"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              All products →
            </Link>
          </CardHeader>
          <CardContent>
            {computed.topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <ul className="space-y-2">
                {computed.topProducts.map((p, i) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <div className="min-w-0 flex-1">
                      <span className="text-muted-foreground mr-2">{i + 1}.</span>
                      <span className="font-medium">{p.name}</span>
                    </div>
                    <div className="flex gap-4 text-xs text-muted-foreground tabular-nums">
                      <span>{p.units} sold</span>
                      <span className="text-foreground">{formatPrice(p.revenue)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Heart className="h-4 w-4 text-rose-500" />
              Most wishlisted
            </CardTitle>
            <Link
              href="/admin/products"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Manage →
            </Link>
          </CardHeader>
          <CardContent>
            {computed.topWishlist.length === 0 ? (
              <p className="text-sm text-muted-foreground">No products wishlisted yet.</p>
            ) : (
              <ul className="space-y-2">
                {computed.topWishlist.map((w, i) => (
                  <li key={w.productId} className="flex items-center justify-between text-sm">
                    <div className="min-w-0 flex-1">
                      <span className="text-muted-foreground mr-2">{i + 1}.</span>
                      <Link
                        href={`/products/${w.productSlug}`}
                        className="font-medium hover:underline"
                      >
                        {w.productName}
                      </Link>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {w.count} {w.count === 1 ? 'save' : 'saves'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Low stock
            </CardTitle>
            <Link
              href="/admin/products"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Manage →
            </Link>
          </CardHeader>
          <CardContent>
            {computed.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Inventory looks healthy across the board.
              </p>
            ) : (
              <ul className="space-y-2">
                {computed.lowStock.map(({ p, total }) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                    <span
                      className={
                        total === 0
                          ? 'text-destructive tabular-nums'
                          : 'text-amber-600 dark:text-amber-400 tabular-nums'
                      }
                    >
                      {total === 0 ? 'Out of stock' : `${total} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Recent orders
            </CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              All orders →
            </Link>
          </CardHeader>
          <CardContent>
            {computed.recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="space-y-2">
                {computed.recentOrders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs text-muted-foreground">
                        {o.id.slice(-8).toUpperCase()}
                      </div>
                      <div className="truncate">{o.email}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={STATUS_VARIANT[o.status]}>{o.status}</Badge>
                      <span className="tabular-nums">{formatPrice(orderTotal(o))}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Ticket className="h-4 w-4" />
              Top discount codes
            </CardTitle>
            <Link
              href="/admin/discount-codes"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Manage →
            </Link>
          </CardHeader>
          <CardContent>
            {computed.topCodes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No codes redeemed yet.</p>
            ) : (
              <ul className="space-y-2">
                {computed.topCodes.map((c) => (
                  <li key={c.code} className="flex items-center justify-between text-sm">
                    <span className="font-mono font-medium">{c.code}</span>
                    <div className="flex gap-4 text-xs text-muted-foreground tabular-nums">
                      <span>{c.uses} uses</span>
                      <span className="text-foreground">−{formatPrice(c.saved)} saved</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order status breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {(['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
              (s) => (
                <Badge key={s} variant={STATUS_VARIANT[s]}>
                  {s}: {computed.statusBreakdown.get(s) ?? 0}
                </Badge>
              )
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
