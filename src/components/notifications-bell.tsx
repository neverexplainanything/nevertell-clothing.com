'use client'

import Link from 'next/link'
import { Bell, BellOff, Package, RefreshCw, Sparkles, Tag, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { useAuth } from '@/lib/auth-context'
import { useNotifications, type Notification } from '@/lib/notifications-context'
import { useLocale } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'

export function NotificationsBell() {
  const { user, isLoading: authLoading } = useAuth()
  const { notifications, unreadCount, markRead, markAllRead, remove } = useNotifications()
  const { t } = useLocale()

  if (authLoading) {
    return <div className="size-8" />
  }

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" size="icon" aria-label={t.notifications.bellAria} />}
      >
        <div className="relative">
          <Bell className="h-5 w-5" />
          {user && unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium leading-none text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-medium">{t.notifications.title}</p>
          {user && notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={() => markAllRead()}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {t.notifications.markAllRead}
            </button>
          )}
        </div>

        {!user ? (
          <div className="flex flex-col items-center px-4 py-8 text-center">
            <BellOff className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t.notifications.signInPrompt}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-8 text-center">
            <BellOff className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">{t.notifications.empty}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t.notifications.emptyHint}</p>
          </div>
        ) : (
          <ul className="max-h-96 overflow-y-auto">
            {notifications.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                onMarkRead={() => markRead(n.id)}
                onRemove={() => remove(n.id)}
              />
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

function NotificationRow({
  notification,
  onMarkRead,
  onRemove,
}: {
  notification: Notification
  onMarkRead: () => void
  onRemove: () => void
}) {
  const { t } = useLocale()
  const Icon =
    notification.type === 'restock'
      ? RefreshCw
      : notification.type === 'wishlist_sale'
        ? Tag
        : notification.type === 'now_available'
          ? Sparkles
          : Package
  const typeLabel =
    notification.type === 'restock'
      ? t.notifications.typeRestock
      : notification.type === 'wishlist_sale'
        ? t.notifications.typeWishlistSale
        : notification.type === 'now_available'
          ? t.notifications.typeNowAvailable
          : t.notifications.typeNewProduct
  const href = notification.product ? `/products?ref=notification` : '/products'

  return (
    <li
      className={cn(
        'group flex items-start gap-3 border-b px-3 py-3 last:border-b-0',
        !notification.read && 'bg-accent/10'
      )}
    >
      <div className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{typeLabel}</p>
        <Link
          href={href}
          onClick={onMarkRead}
          className="block text-sm font-medium leading-tight hover:underline underline-offset-2"
        >
          {notification.title}
        </Link>
        {notification.body && (
          <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{notification.body}</p>
        )}
        <p className="mt-1 text-[10px] text-muted-foreground">
          {formatRelative(notification.created, t)}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t.notifications.remove}
        className="shrink-0 rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </li>
  )
}

function formatRelative(iso: string, t: ReturnType<typeof useLocale>['t']): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diff = Date.now() - then
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t.notifications.justNow
  if (minutes < 60) return t.notifications.minutesAgo.replace('{count}', String(minutes))
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t.notifications.hoursAgo.replace('{count}', String(hours))
  const days = Math.floor(hours / 24)
  return t.notifications.daysAgo.replace('{count}', String(days))
}
