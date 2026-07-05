'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './auth-context'
import { getSupabaseBrowserClient } from './supabase/client'
import { getProductsByIds, type DiscountCode } from './api'
import type { Product } from './products'

export type CartItem = {
  product: Product
  size: string
  quantity: number
}

type CartContextType = {
  items: CartItem[]
  addItem: (product: Product, size: string) => void
  removeItem: (productId: string, size: string) => void
  updateQuantity: (productId: string, size: string, quantity: number) => void
  clearCart: () => void
  totalItems: number
  totalPrice: number
  discount: DiscountCode | null
  applyDiscount: (discount: DiscountCode) => void
  removeDiscount: () => void
  discountAmount: number
  total: number
}

const CartContext = createContext<CartContextType | null>(null)

// The serialised shape that lives on the user record. Product details are
// re-hydrated from the catalogue on the next load, so the persisted blob
// stays tiny regardless of how many items the customer has.
type StoredCart = {
  items: { productId: string; size: string; quantity: number }[]
  discount: DiscountCode | null
}

const SAVE_DEBOUNCE_MS = 500

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const [items, setItems] = useState<CartItem[]>([])
  const [discount, setDiscount] = useState<DiscountCode | null>(null)

  // Track whether the initial server-side load has completed for the current
  // user. We avoid persisting writes back until then so the empty starting
  // state doesn't overwrite a previously-saved cart.
  const loadedFor = useRef<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load cart from the server when the user signs in (and merge any guest
  // items the visitor had built up before logging in).
  useEffect(() => {
    if (authLoading) return
    let cancelled = false

    async function hydrate() {
      if (!user) {
        loadedFor.current = null
        // Don't blow away the guest's in-memory cart on sign-out — they may
        // immediately sign back in or continue browsing.
        return
      }
      const cart = (user.cart as StoredCart | null) ?? null
      const storedItems = cart?.items ?? []

      // Merge any in-memory cart (built up while signed-out) with what's
      // stored on the user. Quantity is summed if the same product+size
      // appears in both, so we never silently lose a guest cart.
      const merged = new Map<string, { productId: string; size: string; quantity: number }>()
      for (const stored of storedItems) {
        const key = `${stored.productId}|${stored.size}`
        merged.set(key, { ...stored })
      }
      for (const item of items) {
        const key = `${item.product.id}|${item.size}`
        const existing = merged.get(key)
        if (existing) existing.quantity += item.quantity
        else
          merged.set(key, {
            productId: item.product.id,
            size: item.size,
            quantity: item.quantity,
          })
      }
      const lines = [...merged.values()]
      const productIds = [...new Set(lines.map((l) => l.productId))]
      const products = await getProductsByIds(productIds)
      if (cancelled) return

      const byId = new Map(products.map((p) => [p.id, p]))
      const next: CartItem[] = []
      for (const line of lines) {
        const product = byId.get(line.productId)
        if (!product) continue // product deleted since the cart was saved
        next.push({ product, size: line.size, quantity: Math.max(1, line.quantity) })
      }

      setItems(next)
      // Server cart takes priority for the discount — if the user didn't have
      // one saved, keep whatever the in-memory state held.
      if (cart?.discount) setDiscount(cart.discount)
      loadedFor.current = user.id
    }

    hydrate()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading])

  // Persist cart changes back to the signed-in user (debounced). Saves are
  // best-effort — a transient backend hiccup shouldn't crash the cart, the
  // next change will retry the write.
  useEffect(() => {
    if (!user || loadedFor.current !== user.id) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      const payload: StoredCart = {
        items: items.map((i) => ({
          productId: i.product.id,
          size: i.size,
          quantity: i.quantity,
        })),
        discount,
      }
      // Persist to profiles.cart (RLS: self-update only). Best-effort — a
      // transient failure is non-critical since the cart still works locally
      // and the next change retries.
      getSupabaseBrowserClient()
        .from('profiles')
        .update({ cart: payload })
        .eq('id', user.id)
        .then(undefined, () => {})
    }, SAVE_DEBOUNCE_MS)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [items, discount, user])

  const addItem = useCallback((product: Product, size: string) => {
    const cap = product.stockBySize?.[size]
    if (cap === 0) return
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id && i.size === size)
      if (existing) {
        const nextQty =
          typeof cap === 'number' ? Math.min(existing.quantity + 1, cap) : existing.quantity + 1
        if (nextQty === existing.quantity) return prev
        return prev.map((i) =>
          i.product.id === product.id && i.size === size ? { ...i, quantity: nextQty } : i
        )
      }
      return [...prev, { product, size, quantity: 1 }]
    })
  }, [])

  const removeItem = useCallback((productId: string, size: string) => {
    setItems((prev) => prev.filter((i) => !(i.product.id === productId && i.size === size)))
  }, [])

  const updateQuantity = useCallback((productId: string, size: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => !(i.product.id === productId && i.size === size)))
    } else {
      setItems((prev) =>
        prev.map((i) => {
          if (i.product.id !== productId || i.size !== size) return i
          const cap = i.product.stockBySize?.[size]
          const next = typeof cap === 'number' ? Math.min(quantity, cap) : quantity
          return { ...i, quantity: next }
        })
      )
    }
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setDiscount(null)
  }, [])

  const applyDiscount = useCallback((d: DiscountCode) => setDiscount(d), [])
  const removeDiscount = useCallback(() => setDiscount(null), [])

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalPrice = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)

  // If the cart falls below the discount's minimum after items change, drop the discount silently.
  const discountValid =
    discount !== null && (discount.minSubtotal === 0 || totalPrice >= discount.minSubtotal)
  const effectiveDiscount = discountValid ? discount : null
  const discountAmount = effectiveDiscount
    ? +((totalPrice * effectiveDiscount.discountPercent) / 100).toFixed(2)
    : 0
  const total = Math.max(0, totalPrice - discountAmount)

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        discount: effectiveDiscount,
        applyDiscount,
        removeDiscount,
        discountAmount,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
