'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Package, ChevronRight, ShoppingBag } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { getMyOrders, type Order, type OrderStatus } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useLocale } from '@/lib/i18n/client'
import type { Dictionary } from '@/lib/i18n/dictionaries'

const STATUS_VARIANT: Record<OrderStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  pending: 'secondary',
  processing: 'default',
  shipped: 'default',
  delivered: 'outline',
  cancelled: 'destructive',
}

function statusLabel(status: OrderStatus, t: Dictionary): string {
  return t.orders.status[status]
}

function orderRef(id: string): string {
  return id ? id.slice(-8).toUpperCase() : '—'
}

export default function OrdersPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { t, formatPrice, formatDate } = useLocale()
  const router = useRouter()

  const [orders, setOrders] = useState<Order[] | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/')
    }
  }, [authLoading, user, router])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    getMyOrders().then((rows) => {
      if (!cancelled) setOrders(rows)
    })
    return () => {
      cancelled = true
    }
  }, [user])

  if (authLoading || !user) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
        <div className="animate-pulse space-y-3 mb-8">
          <div className="h-8 w-48 rounded-lg bg-muted" />
          <div className="h-4 w-64 rounded-lg bg-muted" />
        </div>
        <div className="animate-pulse h-32 rounded-xl bg-muted" />
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{t.orders.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t.orders.description}</p>
      </div>

      {orders === null ? (
        <div className="space-y-4">
          <div className="animate-pulse h-32 rounded-xl bg-muted" />
          <div className="animate-pulse h-32 rounded-xl bg-muted" />
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center text-center py-16">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold mb-1">{t.orders.noOrdersYet}</h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm">{t.orders.noOrdersHint}</p>
            <Button render={<Link href="/products" />}>
              <ShoppingBag className="h-4 w-4" />
              {t.orders.startShopping}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)
            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block rounded-xl border bg-card transition-colors hover:bg-muted/40"
              >
                <div className="flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="font-medium">
                        {t.orders.orderNumber}
                        {orderRef(order.id)}
                      </span>
                      <Badge variant={STATUS_VARIANT[order.status]}>
                        {statusLabel(order.status, t)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t.orders.placed} {formatDate(order.created)} · {itemCount}{' '}
                      {itemCount === 1 ? t.orders.item : t.orders.items}
                    </p>
                    {order.items.length > 0 && (
                      <>
                        <Separator className="my-3" />
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {order.items.map((i) => i.productName).join(', ')}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-medium">
                      {formatPrice(Math.max(0, order.subtotal - order.discountAmount))}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
