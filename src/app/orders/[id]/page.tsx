'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams, useSearchParams } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Package } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import {
  getOrderById,
  getReturnRequests,
  createReturnRequest,
  type Order,
  type OrderStatus,
  type ReturnRequest,
} from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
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

type LoadState = { kind: 'loading' } | { kind: 'found'; order: Order } | { kind: 'missing' }

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const { user, isLoading: authLoading } = useAuth()
  const { t } = useLocale()
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

  // `?placed=1` is appended by checkout right after a successful payment.
  // Capture it once at mount so the confirmation survives the URL cleanup.
  const [justPlaced] = useState(() => searchParams.get('placed') === '1')
  // Strip the param from the URL so a refresh or a shared/bookmarked link
  // doesn't replay the "order placed" confirmation.
  useEffect(() => {
    if (justPlaced) window.history.replaceState(null, '', window.location.pathname)
  }, [justPlaced])

  useEffect(() => {
    if (authLoading || !id) return
    let cancelled = false
    getOrderById(id).then((order) => {
      if (cancelled) return
      setState(order ? { kind: 'found', order } : { kind: 'missing' })
    })
    return () => {
      cancelled = true
    }
  }, [authLoading, id])

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
        <div className="animate-pulse h-8 w-48 rounded-lg bg-muted mb-8" />
        <div className="animate-pulse h-64 rounded-xl bg-muted" />
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 max-w-3xl">
      <div className="flex items-center gap-3 mb-8">
        {user ? (
          <Button variant="ghost" size="sm" render={<Link href="/orders" />}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            {t.orderDetail.allOrders}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" render={<Link href="/" />}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            {t.info.backToHome}
          </Button>
        )}
      </div>

      {state.kind === 'loading' ? (
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 rounded-lg bg-muted" />
          <div className="h-64 rounded-xl bg-muted" />
        </div>
      ) : state.kind === 'missing' ? (
        <Card>
          <CardContent className="flex flex-col items-center text-center py-16">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold mb-1">{t.orderDetail.orderNotFound}</h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm">
              {t.orderDetail.orderNotFoundHint}
            </p>
            {user ? (
              <Button render={<Link href="/orders" />}>{t.orderDetail.backToMyOrders}</Button>
            ) : (
              <Button render={<Link href="/" />}>{t.info.backToHome}</Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <OrderDetail
          order={state.order}
          justPlaced={justPlaced}
          isSignedIn={!!user}
          isOwner={!!user && state.order.user === user.id}
        />
      )}
    </div>
  )
}

function OrderPlacedBanner({ email, isSignedIn }: { email: string; isSignedIn: boolean }) {
  const { t } = useLocale()
  return (
    <div className="mb-8 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="flex-1 min-w-0 space-y-1">
          <p className="font-medium">{t.orderDetail.confirmationTitle}</p>
          <p className="text-sm text-emerald-800/90 dark:text-emerald-200/80 break-words">
            {email
              ? t.orderDetail.confirmationBody.replace('{email}', email)
              : t.orderDetail.confirmationBodyNoEmail}
          </p>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-300/70">
            {isSignedIn ? t.orderDetail.confirmationHint : t.orderDetail.confirmationHintGuest}
          </p>
        </div>
      </div>
    </div>
  )
}

function ReturnSection({ orderId }: { orderId: string }) {
  const { t, formatDate } = useLocale()
  const labels = t.orderDetail
  const [requests, setRequests] = useState<ReturnRequest[] | null>(null)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getReturnRequests(orderId).then((rows) => {
      if (!cancelled) setRequests(rows)
    })
    return () => {
      cancelled = true
    }
  }, [orderId])

  const statusLabels: Record<ReturnRequest['status'], string> = {
    requested: labels.returnStatusRequested,
    approved: labels.returnStatusApproved,
    rejected: labels.returnStatusRejected,
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!reason.trim()) {
      setError(labels.returnReasonRequired)
      return
    }
    setSubmitting(true)
    const result = await createReturnRequest({ orderId, reason })
    setSubmitting(false)
    if (result.ok) {
      setRequests((prev) => [result.request, ...(prev ?? [])])
      setOpen(false)
      setReason('')
    } else {
      setError(labels.returnError)
    }
  }

  const existing = requests?.[0]

  return (
    <Card className="mt-6">
      <CardHeader className="border-b">
        <CardTitle>{labels.returnTitle}</CardTitle>
      </CardHeader>
      <CardContent className="pt-5 text-sm">
        {requests === null ? (
          <div className="h-5 w-48 rounded bg-muted animate-pulse" />
        ) : existing ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">{labels.returnStatusLabel}:</span>
              <Badge variant={existing.status === 'rejected' ? 'destructive' : 'secondary'}>
                {statusLabels[existing.status]}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {labels.returnPending.replace('{date}', formatDate(existing.created))}
            </p>
            <p className="text-muted-foreground">{existing.reason}</p>
          </div>
        ) : open ? (
          <form onSubmit={submit} className="space-y-3">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder={labels.returnReasonPlaceholder}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? labels.returnSubmitting : labels.returnSubmit}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                {labels.returnCancel}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground">{labels.returnIntro}</p>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              {labels.returnCta}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function OrderDetail({
  order,
  justPlaced,
  isSignedIn,
  isOwner,
}: {
  order: Order
  justPlaced: boolean
  isSignedIn: boolean
  isOwner: boolean
}) {
  const { t, formatPrice, formatDate } = useLocale()
  const addr = order.shippingAddress
  const billingAddr = order.billingAddress
  // Empty billing block = customer chose "same as shipping" at checkout.
  const billingMatchesShipping = !billingAddr
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <>
      {justPlaced && <OrderPlacedBanner email={order.email} isSignedIn={isSignedIn} />}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
        <h1 className="text-3xl font-semibold">
          {t.orders.orderNumber}
          {orderRef(order.id)}
        </h1>
        <Badge variant={STATUS_VARIANT[order.status]}>{statusLabel(order.status, t)}</Badge>
      </div>
      <p className="text-muted-foreground text-sm mb-8">
        {t.orderDetail.placedOn} {formatDate(order.created, true)} · {itemCount}{' '}
        {itemCount === 1 ? t.orders.item : t.orders.items}
      </p>

      <Card className="mb-6">
        <CardHeader className="border-b">
          <CardTitle>{t.orderDetail.itemsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          {order.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.orderDetail.noItemsRecorded}</p>
          ) : (
            <div className="space-y-6">
              {order.items.map((item, i) => (
                <div key={`${item.productId}-${item.size}-${i}`}>
                  <div className="flex gap-4">
                    {item.productImage ? (
                      <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image
                          src={item.productImage}
                          alt={item.productName}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>
                    ) : (
                      <div className="h-24 w-20 flex-shrink-0 rounded-lg bg-muted" />
                    )}
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        {item.productSlug ? (
                          <Link
                            href={`/products/${item.productSlug}`}
                            className="font-medium hover:underline"
                          >
                            {item.productName}
                          </Link>
                        ) : (
                          <span className="font-medium">{item.productName}</span>
                        )}
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {t.cart.sizeLabel} {item.size}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {t.orderDetail.qty} {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="font-medium whitespace-nowrap">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                  {i < order.items.length - 1 && <Separator className="mt-6" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader className="border-b">
          <CardTitle>{t.orderDetail.summary}</CardTitle>
        </CardHeader>
        <CardContent className="pt-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t.cart.subtotal}</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.cart.discount}
                {order.discountCode ? ` (${order.discountCode})` : ''}
              </span>
              <span>−{formatPrice(order.discountAmount)}</span>
            </div>
          )}
          {order.shippingCost > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t.cart.shipping}</span>
              <span>{formatPrice(order.shippingCost)}</span>
            </div>
          )}
          <Separator className="my-3" />
          <div className="flex justify-between font-medium">
            <span>{t.cart.total}</span>
            <span>
              {formatPrice(Math.max(0, order.subtotal - order.discountAmount) + order.shippingCost)}
            </span>
          </div>
          {order.taxAmount > 0 && (
            <p className="text-right text-xs text-muted-foreground">
              {t.cart.vatIncluded.replace('{amount}', formatPrice(order.taxAmount))}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>{t.orderDetail.shipping}</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 text-sm">
            {order.shippingName && <p className="font-medium">{order.shippingName}</p>}
            {addr ? (
              <div className="text-muted-foreground mt-1 space-y-0.5">
                {addr.line1 && <p>{addr.line1}</p>}
                {addr.line2 && <p>{addr.line2}</p>}
                {(addr.city || addr.state || addr.postalCode) && (
                  <p>{[addr.city, addr.state, addr.postalCode].filter(Boolean).join(', ')}</p>
                )}
                {addr.country && <p>{addr.country}</p>}
              </div>
            ) : (
              <p className="text-muted-foreground mt-1">{t.orderDetail.noShippingAddress}</p>
            )}
            {order.email && <p className="text-muted-foreground mt-3 break-all">{order.email}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>{t.orderDetail.billing}</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 text-sm">
            {billingMatchesShipping ? (
              <p className="text-muted-foreground">{t.orderDetail.billingSameAsShipping}</p>
            ) : (
              <>
                {(order.billingName || order.shippingName) && (
                  <p className="font-medium">{order.billingName || order.shippingName}</p>
                )}
                <div className="text-muted-foreground mt-1 space-y-0.5">
                  {billingAddr.line1 && <p>{billingAddr.line1}</p>}
                  {billingAddr.line2 && <p>{billingAddr.line2}</p>}
                  {(billingAddr.city || billingAddr.state || billingAddr.postalCode) && (
                    <p>
                      {[billingAddr.city, billingAddr.state, billingAddr.postalCode]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  {billingAddr.country && <p>{billingAddr.country}</p>}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {isOwner && order.status !== 'cancelled' && <ReturnSection orderId={order.id} />}
    </>
  )
}
