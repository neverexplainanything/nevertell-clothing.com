'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import {
  LayoutDashboard,
  LayoutTemplate,
  Package,
  FolderTree,
  Star,
  Ticket,
  ShoppingBag,
  Undo2,
  Bell,
  ArrowLeft,
  Sparkles,
  Users,
  Image as ImageIcon,
  Megaphone,
  MessageSquare,
  ScrollText,
  Plug,
  SlidersHorizontal,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/hero', label: 'Homepage hero', icon: LayoutTemplate },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/discount-codes', label: 'Discount codes', icon: Ticket },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/returns', label: 'Returns', icon: Undo2 },
  { href: '/admin/stock-reminders', label: 'Restock requests', icon: Bell },
  { href: '/admin/presaves', label: 'Pre-saves', icon: Sparkles },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
  { href: '/admin/media', label: 'Media', icon: ImageIcon },
  { href: '/admin/notifications', label: 'Broadcast', icon: Megaphone },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { href: '/admin/integrations', label: 'Integrations', icon: Plug },
  { href: '/admin/settings', label: 'Settings', icon: SlidersHorizontal },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isAdmin = !!user?.isAdmin

  useEffect(() => {
    if (!isLoading && !isAdmin) router.replace('/')
  }, [isLoading, isAdmin, router])

  if (isLoading || !isAdmin) {
    return (
      <div className="container mx-auto px-4 sm:px-6 py-10 max-w-5xl">
        <div className="animate-pulse space-y-3">
          <div className="h-8 w-48 rounded-lg bg-muted" />
          <div className="h-32 rounded-xl bg-muted" />
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 max-w-7xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3 w-3" /> Back to store
          </Link>
          <h1 className="text-2xl font-semibold mt-1">Admin</h1>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <nav className="space-y-1 md:sticky md:top-20 md:self-start">
          {NAV.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                  active
                    ? 'bg-muted text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}
