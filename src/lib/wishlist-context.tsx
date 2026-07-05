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

// The wishlist is product-scoped (not size-scoped) to match how users think
// about saving items. Signed-in users sync to Supabase (RLS-scoped to the
// owner); guests persist to localStorage and their entries are merged in on
// sign-in.

type WishlistContextType = {
  productIds: Set<string>
  isLoading: boolean
  has: (productId: string) => boolean
  add: (productId: string) => Promise<void>
  remove: (productId: string) => Promise<void>
  toggle: (productId: string) => Promise<void>
  clear: () => Promise<void>
}

const WishlistContext = createContext<WishlistContextType | null>(null)

const GUEST_STORAGE_KEY = 'nevertell-wishlist-guest'

function readGuest(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeGuest(ids: Iterable<string>) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify([...ids]))
  } catch {
    // quota / privacy mode — guest wishlist is best-effort
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const [productIds, setProductIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
  // product_id → wishlist_items row id, so remove() can delete without a lookup.
  const rowByProduct = useRef<Map<string, string>>(new Map())

  useEffect(() => {
    if (authLoading) return
    let cancelled = false
    const supabase = getSupabaseBrowserClient()

    async function load() {
      if (!user) {
        rowByProduct.current.clear()
        if (!cancelled) {
          setProductIds(new Set(readGuest()))
          setIsLoading(false)
        }
        return
      }

      setIsLoading(true)
      try {
        const { data, error } = await supabase.from('wishlist_items').select('id, product_id')
        if (error) throw error
        if (cancelled) return

        const ids = new Set<string>()
        const map = new Map<string, string>()
        for (const row of data ?? []) {
          ids.add(row.product_id)
          map.set(row.product_id, row.id)
        }

        // Merge any guest entries from before sign-in.
        const toMerge = readGuest().filter((id) => !ids.has(id))
        if (toMerge.length > 0) {
          const { data: inserted } = await supabase
            .from('wishlist_items')
            .insert(toMerge.map((product_id) => ({ user_id: user.id, product_id })))
            .select('id, product_id')
          for (const row of inserted ?? []) {
            ids.add(row.product_id)
            map.set(row.product_id, row.id)
          }
          writeGuest([])
        }

        rowByProduct.current = map
        setProductIds(ids)
      } catch {
        rowByProduct.current.clear()
        setProductIds(new Set())
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  const has = useCallback((productId: string) => productIds.has(productId), [productIds])

  const add = useCallback(
    async (productId: string) => {
      if (productIds.has(productId)) return
      if (user) {
        const { data } = await getSupabaseBrowserClient()
          .from('wishlist_items')
          .insert({ user_id: user.id, product_id: productId })
          .select('id')
          .maybeSingle()
        if (data) rowByProduct.current.set(productId, data.id)
      }
      setProductIds((prev) => {
        if (prev.has(productId)) return prev
        const next = new Set(prev)
        next.add(productId)
        if (!user) writeGuest(next)
        return next
      })
    },
    [productIds, user]
  )

  const remove = useCallback(
    async (productId: string) => {
      if (!productIds.has(productId)) return
      if (user) {
        const rowId = rowByProduct.current.get(productId)
        if (rowId) {
          await getSupabaseBrowserClient().from('wishlist_items').delete().eq('id', rowId)
          rowByProduct.current.delete(productId)
        }
      }
      setProductIds((prev) => {
        if (!prev.has(productId)) return prev
        const next = new Set(prev)
        next.delete(productId)
        if (!user) writeGuest(next)
        return next
      })
    },
    [productIds, user]
  )

  const toggle = useCallback(
    (productId: string) => (productIds.has(productId) ? remove(productId) : add(productId)),
    [productIds, add, remove]
  )

  const clear = useCallback(async () => {
    if (user) {
      await getSupabaseBrowserClient().from('wishlist_items').delete().eq('user_id', user.id)
      rowByProduct.current.clear()
    } else {
      writeGuest([])
    }
    setProductIds(new Set())
  }, [user])

  return (
    <WishlistContext.Provider value={{ productIds, isLoading, has, add, remove, toggle, clear }}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
