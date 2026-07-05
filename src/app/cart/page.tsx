'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { DiscountCodeForm } from '@/components/discount-code-form'
import { PaymentMethods } from '@/components/payment-methods'
import { useCart } from '@/lib/cart-context'
import { useLocale } from '@/lib/i18n/client'

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, discount, discountAmount, total } =
    useCart()
  const { t, formatPrice } = useLocale()

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-20 text-center">
        <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
        <h1 className="text-2xl font-semibold mb-2">{t.cart.empty}</h1>
        <p className="text-muted-foreground mb-8">{t.cart.haventAddedAnything}</p>
        <Button render={<Link href="/products" />}>{t.cart.continueShoppingCta}</Button>
      </div>
    )
  }

  const shipping: number = 0

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Button variant="ghost" size="sm" render={<Link href="/products" />}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          {t.cart.continueShoppingCta}
        </Button>
      </div>

      <h1 className="text-3xl font-semibold mb-8">{t.cart.shoppingBag}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Items */}
        <div className="lg:col-span-2 space-y-6">
          {items.map((item) => (
            <div key={`${item.product.id}-${item.size}`}>
              <div className="flex gap-6">
                <div className="relative h-32 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={item.product.image}
                    alt={item.product.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between">
                    <div>
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="font-medium hover:underline"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-sm text-muted-foreground mt-1 capitalize">
                        {item.product.subcategory}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t.cart.sizeLabel} {item.size}
                      </p>
                    </div>
                    <p className="font-medium">{formatPrice(item.product.price * item.quantity)}</p>
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-4">
                    <div className="flex items-center gap-2 border rounded-full px-2 py-1">
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.size, item.quantity - 1)
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-muted transition-colors"
                        aria-label={t.cart.decreaseQuantity}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-sm w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.size, item.quantity + 1)
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-muted transition-colors"
                        aria-label={t.cart.increaseQuantity}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.product.id, item.size)}
                      className="text-muted-foreground hover:text-destructive transition-colors text-sm flex items-center gap-1"
                    >
                      <Trash2 className="h-4 w-4" />
                      {t.cart.remove}
                    </button>
                  </div>
                </div>
              </div>
              <Separator className="mt-6" />
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border p-6 space-y-4 sticky top-24">
            <h2 className="text-lg font-semibold">{t.cart.orderSummary}</h2>
            <Separator />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.cart.subtotal}</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>
              {discount && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t.cart.discount} ({discount.code} · {discount.discountPercent}%)
                  </span>
                  <span className="text-foreground">−{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.cart.shipping}</span>
                <span>{shipping === 0 ? t.cart.free : formatPrice(shipping)}</span>
              </div>
            </div>
            <Separator />
            <DiscountCodeForm />
            <Separator />
            <div className="flex justify-between font-medium">
              <span>{t.cart.total}</span>
              <span>{formatPrice(total)}</span>
            </div>
            <p className="text-right text-xs text-muted-foreground">{t.cart.pricesIncludeVat}</p>
            <Button size="lg" className="w-full" render={<Link href="/checkout" />}>
              {t.cart.proceedToCheckout}
            </Button>
            <p className="text-xs text-muted-foreground text-center">{t.cart.freeShippingNote}</p>
            <div className="flex flex-col items-center gap-2 pt-1">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {t.footer.weAccept}
              </span>
              <PaymentMethods className="justify-center" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
