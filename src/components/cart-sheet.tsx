'use client'

import { useState } from 'react'
import { ShoppingBag, Plus, Minus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { DiscountCodeForm } from '@/components/discount-code-form'
import { useCart } from '@/lib/cart-context'
import { useLocale } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'

export function CartSheet() {
  const {
    items,
    removeItem,
    updateQuantity,
    totalItems,
    totalPrice,
    discount,
    discountAmount,
    total,
  } = useCart()
  const { t, formatPrice } = useLocale()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  function handleCheckout() {
    setOpen(false)
    router.push('/checkout')
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon" className="relative" aria-label={t.cart.openCart} />
          }
        >
          <ShoppingBag className="h-5 w-5" />
          {totalItems > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background text-[10px] font-medium">
              {totalItems}
            </span>
          )}
        </SheetTrigger>
        <SheetContent className="flex flex-col w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              {t.cart.shoppingBag} ({totalItems})
            </SheetTitle>
          </SheetHeader>

          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 gap-4 px-4 text-center">
              <ShoppingBag className="h-12 w-12 text-muted-foreground" />
              <div>
                <p className="font-medium">{t.cart.empty}</p>
                <p className="text-sm text-muted-foreground mt-1">{t.cart.emptyHint}</p>
              </div>
              <SheetClose
                nativeButton={false}
                render={
                  <Link href="/products" className={buttonVariants({ variant: 'outline' })} />
                }
              >
                {t.cart.continueShopping}
              </SheetClose>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 [scrollbar-gutter:stable_both-edges]">
                {items.map((item) => (
                  <div key={`${item.product.id}-${item.size}`} className="flex gap-4">
                    <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between">
                        <div>
                          <p className="text-sm font-medium">{item.product.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {t.cart.sizeLabel} {item.size}
                          </p>
                        </div>
                        <button
                          onClick={() => removeItem(item.product.id, item.size)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={t.cart.removeItem}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.size, item.quantity - 1)
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-full border hover:bg-muted transition-colors"
                            aria-label={t.cart.decreaseQuantity}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-sm w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.size, item.quantity + 1)
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-full border hover:bg-muted transition-colors"
                            aria-label={t.cart.increaseQuantity}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-sm font-medium">
                          {formatPrice(item.product.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 px-4 pt-4 pb-4">
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t.cart.subtotal}</span>
                  <span className="font-medium">{formatPrice(totalPrice)}</span>
                </div>
                {discount && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t.cart.discount} ({discount.code})
                    </span>
                    <span className="font-medium">−{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t.cart.shipping}</span>
                  <span className="text-muted-foreground">{t.cart.calculatedAtCheckout}</span>
                </div>
                <Separator />
                <DiscountCodeForm />
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>{t.cart.total}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <Button className="w-full" size="lg" onClick={handleCheckout}>
                  {t.cart.checkout}
                </Button>
                <SheetClose
                  nativeButton={false}
                  render={
                    <Link
                      href="/cart"
                      className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                    />
                  }
                >
                  {t.cart.viewFullBag}
                </SheetClose>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
