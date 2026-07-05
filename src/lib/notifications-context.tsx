'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth-context'
import { getSupabaseBrowserClient } from './supabase/client'

export type NotificationType = 'new_product' | 'restock' | 'wishlist_sale' | 'now_available'

export type Notification = {
  id: string
  type: NotificationType
  title: string
  body: string
  product?: string
  read: boolean
  created: string
}

type NotificationsContextType = {
  notifications: Notification[]
  unreadCount: number
  isLoading: boolean
  markRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  remove: (id: string) => Promise<void>
}

const NotificationsContext = createContext<NotificationsContextType | null>(null)

const PAGE_SIZE = 30

type NotificationRow = {
  id: string
  type: NotificationType
  title: string
  body: string | null
  product_id: string | null
  read: boolean
  created_at: string
}

function toNotification(r: NotificationRow): Notification {
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body ?? '',
    product: r.product_id || undefined,
    read: !!r.read,
    created: r.created_at,
  }
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Load + subscribe whenever the user changes. Guests have no inbox.
  useEffect(() => {
    if (authLoading) return
    let cancelled = false
    const supabase = getSupabaseBrowserClient()

    async function load() {
      if (!user) {
        if (!cancelled) {
          setNotifications([])
          setIsLoading(false)
        }
        return
      }
      setIsLoading(true)
      const { data } = await supabase
        .from('notifications')
        .select('id, type, title, body, product_id, read, created_at')
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE)
      if (!cancelled) {
        setNotifications((data as NotificationRow[] | null)?.map(toNotification) ?? [])
        setIsLoading(false)
      }
    }

    load()

    // Guests have no inbox / live channel.
    if (!user)
      return () => {
        cancelled = true
      }

    // Live updates: RLS already scopes the stream to this user, and the channel
    // filter keeps it tight. Failure is non-fatal — the list above still shows.
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => {
          setNotifications((prev) => {
            if (payload.eventType === 'DELETE') {
              return prev.filter((n) => n.id !== (payload.old as { id: string }).id)
            }
            const incoming = toNotification(payload.new as NotificationRow)
            const idx = prev.findIndex((n) => n.id === incoming.id)
            if (idx === -1) return [incoming, ...prev]
            const next = prev.slice()
            next[idx] = incoming
            return next
          })
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [user, authLoading])

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    const { error } = await getSupabaseBrowserClient()
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
    if (error) {
      // Roll back so the badge stays honest.
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)))
    }
  }, [])

  const markAllRead = useCallback(async () => {
    let unreadIds: string[] = []
    setNotifications((prev) => {
      unreadIds = prev.filter((n) => !n.read).map((n) => n.id)
      return prev.map((n) => ({ ...n, read: true }))
    })
    if (unreadIds.length > 0) {
      await getSupabaseBrowserClient()
        .from('notifications')
        .update({ read: true })
        .in('id', unreadIds)
    }
  }, [])

  const remove = useCallback(
    async (id: string) => {
      const snapshot = notifications
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      const { error } = await getSupabaseBrowserClient().from('notifications').delete().eq('id', id)
      if (error) setNotifications(snapshot)
    },
    [notifications]
  )

  const unreadCount = notifications.reduce((n, item) => (item.read ? n : n + 1), 0)

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, isLoading, markRead, markAllRead, remove }}
    >
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider')
  return ctx
}
