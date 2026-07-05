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

// Pre-saves are a per-product opt-in ("tell me when this drops"), mirroring the
// wishlist shape. Signed-in users sync to Supabase; guests use localStorage and
// their entries merge in on sign-in.

type PresaveContextType = {
  productIds: Set<string>
  isLoading: boolean
  has: (productId: string) => boolean
  add: (productId: string) => Promise<void>
  remove: (productId: string) => Promise<void>
  toggle: (productId: string) => Promise<void>
}

const PresaveContext = createContext<PresaveContextType | null>(null)

const GUEST_STORAGE_KEY = 'nevertell-presaves-guest'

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
    // ignore
  }
}

export function PresaveProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const [productIds, setProductIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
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
        const { data, error } = await supabase.from('presaves').select('id, product_id')
        if (error) throw error
        if (cancelled) return

        const ids = new Set<string>()
        const map = new Map<string, string>()
        for (const row of data ?? []) {
          ids.add(row.product_id)
          map.set(row.product_id, row.id)
        }

        const toMerge = readGuest().filter((id) => !ids.has(id))
        if (toMerge.length > 0) {
          const { data: inserted } = await supabase
            .from('presaves')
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
          .from('presaves')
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
          await getSupabaseBrowserClient().from('presaves').delete().eq('id', rowId)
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

  return (
    <PresaveContext.Provider value={{ productIds, isLoading, has, add, remove, toggle }}>
      {children}
    </PresaveContext.Provider>
  )
}

export function usePresave() {
  const ctx = useContext(PresaveContext)
  if (!ctx) throw new Error('usePresave must be used within PresaveProvider')
  return ctx
}
